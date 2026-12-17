package search_test

import (
	"context"
	"errors"
	"puzzle/research/internal/board"
	"puzzle/research/internal/discovery"
	"puzzle/research/internal/search"
	"testing"
)

func parse(t testing.TB, text string) board.Board {
	t.Helper()
	b, err := board.Parse(text)
	if err != nil {
		t.Fatal(err)
	}
	return b
}

func confirm(t *testing.T, start, goal board.Board, expected int) {
	t.Helper()
	result, err := search.Solve(context.Background(), start, goal)
	if err != nil {
		t.Fatal(err)
	}
	end, err := start.Replay(result.Route)
	if err != nil || end != goal || len(result.Route) != expected {
		t.Fatalf("%s to %s expected %d, got %s", start, goal, expected, result.Route)
	}
}

func TestEveryGoalBlank(t *testing.T) {
	standard := parse(t, board.Standard)
	for blank := range standard {
		goal := standard.Slide(15, blank)
		distances, err := discovery.Distances(context.Background(), goal, 7)
		if err != nil {
			t.Fatal(err)
		}
		for start, distance := range distances {
			confirm(t, start, goal, distance)
		}
	}
}

func TestKnownDistances(t *testing.T) {
	goal := parse(t, "123456789abc0def")
	confirm(t, parse(t, "063427b85dcfa9e1"), parse(t, board.Standard), 26)
	confirm(t, parse(t, "b287134fd90a56ec"), goal, 39)
	confirm(t, parse(t, "24c3a9d85e106f7b"), goal, 46)
}

func TestRejection(t *testing.T) {
	goal := parse(t, board.Standard)
	_, err := search.Solve(context.Background(), parse(t, "213456789abcdef0"), goal)
	if !errors.Is(err, search.ErrUnreachable) {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, err = search.Solve(ctx, goal, goal)
	if !errors.Is(err, context.Canceled) {
		t.Fatal(err)
	}
}

func BenchmarkSolve39(b *testing.B) {
	start := parse(b, "b287134fd90a56ec")
	goal := parse(b, "123456789abc0def")
	ctx := context.Background()
	// Exclude one-time projection table construction from this warm benchmark.
	if _, err := search.Solve(ctx, start, goal); err != nil {
		b.Fatal(err)
	}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		result, err := search.Solve(ctx, start, goal)
		if err != nil || len(result.Route) != 39 {
			b.Fatal(result, err)
		}
	}
}
