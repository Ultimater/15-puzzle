package discovery

import (
	"context"
	"puzzle/research/internal/board"
	"testing"
)

func TestTwoShortestRoutes(t *testing.T) {
	goal, err := board.Parse(board.Standard)
	if err != nil {
		t.Fatal(err)
	}
	start, err := board.Parse("123456789a0fdecb")
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	distances, err := Distances(ctx, goal, 6)
	if err != nil {
		t.Fatal(err)
	}
	paths := map[string]bool{}
	err = Enumerate(ctx, start, distances, func(path string) { paths[path] = true })
	if err != nil || len(paths) != 2 || !paths["RDLURD"] || !paths["DRULDR"] {
		t.Fatal(paths, err)
	}
}
