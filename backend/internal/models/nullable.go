package models

import "encoding/json"

type Nullable[T any] struct {
	Val T
	Set bool
}

func (n *Nullable[T]) UnmarshalJSON(data []byte) error {
	n.Set = true
	if string(data) == "null" {
		return nil
	}
	return json.Unmarshal(data, &n.Val)
}
