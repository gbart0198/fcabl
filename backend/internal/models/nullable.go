package models

import "encoding/json"

// Nullable wraps an optional JSON field so that callers can distinguish between
// a key that was absent from the request body and a key that was explicitly set
// to null.
//
//   - Set == false  →  key was not present in the JSON body
//   - Set == true, Val == zero  →  key was present with value null
//   - Set == true, Val != zero  →  key was present with a concrete value
type Nullable[T any] struct {
	Val T
	Set bool
}

// UnmarshalJSON implements json.Unmarshaler. It is called only when the JSON key
// is present in the payload, so Set is always true after this runs.
func (n *Nullable[T]) UnmarshalJSON(data []byte) error {
	n.Set = true
	if string(data) == "null" {
		// Leave Val as the zero value; the caller checks Set to distinguish.
		return nil
	}
	return json.Unmarshal(data, &n.Val)
}
