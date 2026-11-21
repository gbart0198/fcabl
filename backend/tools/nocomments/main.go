package main

import (
	"bufio"
	"flag"
	"fmt"
	"go/ast"
	"go/format"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

const baselineFile = ".comment-baseline"

type finding struct {
	path  string
	line  int
	text  string
	start int
	end   int
}

var goDirectivePrefixes = []string{"//go:", "//nolint", "//line ", "//export ", "// +build", "//lint:"}

var sqlDirectivePrefixes = []string{"-- name:", "-- +goose"}

var skipDirs = map[string]bool{".git": true, "node_modules": true, "vendor": true, "bruno": true}

func main() {
	list := flag.Bool("list", false, "print every comment instead of checking the ratchet")
	update := flag.Bool("update-baseline", false, "rewrite the baseline to current counts (refuses to raise any count)")
	strip := flag.Bool("strip", false, "delete every comment in the files given as arguments")
	flag.Parse()

	if *strip {
		for _, path := range flag.Args() {
			if err := stripFile(filepath.ToSlash(filepath.Clean(path))); err != nil {
				fmt.Fprintln(os.Stderr, err)
				os.Exit(2)
			}
		}
		return
	}

	findings, err := scan(".")
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}

	if *list {
		for _, f := range findings {
			fmt.Printf("%s:%d: %s\n", f.path, f.line, f.text)
		}
		return
	}

	counts := map[string]int{}
	for _, f := range findings {
		counts[f.path]++
	}
	baseline, err := readBaseline(baselineFile)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}

	var raised, lowered []string
	for path, n := range counts {
		if n > baseline[path] {
			raised = append(raised, fmt.Sprintf("%s: %d comments (baseline %d)", path, n, baseline[path]))
		}
	}
	for path, n := range baseline {
		if counts[path] < n {
			lowered = append(lowered, fmt.Sprintf("%s: %d comments (baseline %d)", path, counts[path], n))
		}
	}
	sort.Strings(raised)
	sort.Strings(lowered)

	if len(raised) > 0 {
		fmt.Fprintln(os.Stderr, "Comments are banned (see docs/adr/0001-no-code-comments.md). New comments found:")
		for _, line := range raised {
			fmt.Fprintln(os.Stderr, "  "+line)
		}
		for _, f := range findings {
			if counts[f.path] > baseline[f.path] {
				fmt.Fprintf(os.Stderr, "    %s:%d: %s\n", f.path, f.line, f.text)
			}
		}
		fmt.Fprintln(os.Stderr, "Make the code say it, or record the decision in docs/adr/.")
		os.Exit(1)
	}

	if *update {
		if err := writeBaseline(baselineFile, counts); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(2)
		}
		fmt.Printf("baseline updated: %d comments in %d files\n", len(findings), len(counts))
		return
	}

	if len(lowered) > 0 {
		fmt.Fprintln(os.Stderr, "Comments were removed; lock in the progress with `go run ./tools/nocomments -update-baseline`:")
		for _, line := range lowered {
			fmt.Fprintln(os.Stderr, "  "+line)
		}
		os.Exit(1)
	}
	fmt.Printf("ok: %d grandfathered comments in %d files\n", len(findings), len(counts))
}

func scan(root string) ([]finding, error) {
	var out []finding
	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			if skipDirs[d.Name()] {
				return filepath.SkipDir
			}
			return nil
		}
		path = filepath.ToSlash(path)
		switch filepath.Ext(path) {
		case ".go":
			found, err := scanGo(path)
			if err != nil {
				return err
			}
			out = append(out, found...)
		case ".sql":
			found, err := scanSQL(path)
			if err != nil {
				return err
			}
			out = append(out, found...)
		}
		return nil
	})
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].path != out[j].path {
			return out[i].path < out[j].path
		}
		return out[i].line < out[j].line
	})
	return out, err
}

func scanGo(path string) ([]finding, error) {
	fset := token.NewFileSet()
	file, err := parser.ParseFile(fset, path, nil, parser.ParseComments)
	if err != nil {
		return nil, err
	}
	if ast.IsGenerated(file) {
		return nil, nil
	}
	var out []finding
	for _, group := range file.Comments {
		for _, c := range group.List {
			if hasPrefix(c.Text, goDirectivePrefixes) {
				continue
			}
			out = append(out, finding{path, fset.Position(c.Slash).Line, firstLine(c.Text), fset.Position(c.Pos()).Offset, fset.Position(c.End()).Offset})
		}
	}
	return out, nil
}

func scanSQL(path string) ([]finding, error) {
	src, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	s := string(src)
	var out []finding
	line := 1
	for i := 0; i < len(s); i++ {
		switch {
		case s[i] == '\n':
			line++
		case s[i] == '\'':
			for i++; i < len(s) && s[i] != '\''; i++ {
				if s[i] == '\n' {
					line++
				}
			}
		case s[i] == '$':
			end := strings.IndexByte(s[i+1:], '$')
			if end < 0 || strings.ContainsAny(s[i+1:i+1+end], " \n\t;(),") {
				continue
			}
			tag := s[i : i+end+2]
			close := strings.Index(s[i+len(tag):], tag)
			if close < 0 {
				continue
			}
			body := s[i : i+len(tag)+close+len(tag)]
			line += strings.Count(body, "\n")
			i += len(body) - 1
		case strings.HasPrefix(s[i:], "--"):
			end := strings.IndexByte(s[i:], '\n')
			if end < 0 {
				end = len(s) - i
			}
			text := s[i : i+end]
			if !hasPrefix(text, sqlDirectivePrefixes) {
				out = append(out, finding{path, line, text, i, i + end})
			}
			i += end - 1
		case strings.HasPrefix(s[i:], "/*"):
			end := strings.Index(s[i:], "*/")
			if end < 0 {
				end = len(s) - i - 2
			}
			text := s[i : i+end+2]
			out = append(out, finding{path, line, firstLine(text), i, i + len(text)})
			line += strings.Count(text, "\n")
			i += end + 1
		}
	}
	return out, nil
}

func hasPrefix(s string, prefixes []string) bool {
	for _, p := range prefixes {
		if strings.HasPrefix(s, p) {
			return true
		}
	}
	return false
}

func firstLine(s string) string {
	if i := strings.IndexByte(s, '\n'); i >= 0 {
		return s[:i] + " …"
	}
	return s
}

func readBaseline(path string) (map[string]int, error) {
	out := map[string]int{}
	f, err := os.Open(path)
	if os.IsNotExist(err) {
		return out, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		fields := strings.Fields(sc.Text())
		if len(fields) != 2 {
			continue
		}
		n, err := strconv.Atoi(fields[1])
		if err != nil {
			return nil, fmt.Errorf("%s: bad count %q", path, fields[1])
		}
		out[fields[0]] = n
	}
	return out, sc.Err()
}

func writeBaseline(path string, counts map[string]int) error {
	paths := make([]string, 0, len(counts))
	for p := range counts {
		paths = append(paths, p)
	}
	sort.Strings(paths)
	var b strings.Builder
	for _, p := range paths {
		fmt.Fprintf(&b, "%s %d\n", p, counts[p])
	}
	return os.WriteFile(path, []byte(b.String()), 0o644)
}

func stripFile(path string) error {
	var found []finding
	var err error
	switch filepath.Ext(path) {
	case ".go":
		found, err = scanGo(path)
	case ".sql":
		found, err = scanSQL(path)
	default:
		return fmt.Errorf("%s: unsupported file type", path)
	}
	if err != nil || len(found) == 0 {
		return err
	}
	src, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	out := removeRanges(src, found)
	if filepath.Ext(path) == ".go" {
		if out, err = format.Source(out); err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
	}
	return os.WriteFile(path, out, 0o644)
}

func removeRanges(src []byte, found []finding) []byte {
	sort.Slice(found, func(i, j int) bool { return found[i].start > found[j].start })
	for _, f := range found {
		lineStart := f.start
		for lineStart > 0 && (src[lineStart-1] == ' ' || src[lineStart-1] == '\t') {
			lineStart--
		}
		lineEnd := f.end
		for lineEnd < len(src) && (src[lineEnd] == ' ' || src[lineEnd] == '\t' || src[lineEnd] == '\r') {
			lineEnd++
		}
		ownLine := (lineStart == 0 || src[lineStart-1] == '\n') && (lineEnd == len(src) || src[lineEnd] == '\n')
		if ownLine {
			if lineEnd < len(src) {
				lineEnd++
			}
			prevBlank := lineStart == 0 || (lineStart >= 2 && src[lineStart-2] == '\n')
			nextBlank := lineEnd < len(src) && src[lineEnd] == '\n'
			if prevBlank && nextBlank {
				lineEnd++
			}
			src = append(src[:lineStart], src[lineEnd:]...)
		} else if lineStart == 0 || src[lineStart-1] == '\n' {
			src = append(src[:f.start], src[lineEnd:]...)
		} else {
			src = append(src[:lineStart], src[f.end:]...)
		}
	}
	return src
}
