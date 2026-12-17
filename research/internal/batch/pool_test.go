package batch

import (
	"context"
	"errors"
	"puzzle/research/internal/board"
	"puzzle/research/internal/search"
	"testing"
)

func TestParallelOrder(t *testing.T) {
	goal, err := board.Parse(board.Standard)
	if err != nil {
		t.Fatal(err)
	}
	samples := Samples(goal, 50, 22, 42)
	results, err := Run(context.Background(), samples, 8)
	if err != nil {
		t.Fatal(err)
	}
	for i, result := range results {
		if result.Start != samples[i].Start.String() {
			t.Fatal("out of order", i)
		}
	}
}
func TestErrorCancelsQueue(t *testing.T) {
	goal, err := board.Parse(board.Standard)
	if err != nil {
		t.Fatal(err)
	}
	samples := Samples(goal, 100, 20, 7)
	samples[0].Start = goal.Slide(0, 1)
	_, err = Run(context.Background(), samples, 4)
	if !errors.Is(err, search.ErrUnreachable) {
		t.Fatal(err)
	}
}
