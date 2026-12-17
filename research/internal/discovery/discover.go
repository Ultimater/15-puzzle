// Package discovery builds a small, exact distance map independently of IDA*.
package discovery

import (
	"context"
	"errors"
	"fmt"
	"puzzle/research/internal/board"
)

const MaxDepth = 16

var ErrBeyondDepth = errors.New("no route within the requested depth")

// Distances walks outward from the goal. All positions at depth d-1
// have been discovered before the first position at d is processed.
func Distances(ctx context.Context, goal board.Board, depth int) (map[board.Board]int, error) {
	if depth < 0 || depth > MaxDepth {
		return nil, fmt.Errorf("depth must be 0 through %d", MaxDepth)
	}
	distances := map[board.Board]int{goal: 0}
	frontier := []board.Board{goal}
	for level := 1; level <= depth; level++ {
		var next []board.Board
		for _, current := range frontier {
			if err := ctx.Err(); err != nil {
				return nil, err
			}
			blank := current.Blank()
			for _, move := range board.Moves(blank) {
				child := current.Slide(blank, move.To)
				if _, known := distances[child]; known {
					continue
				}
				distances[child] = level
				next = append(next, child)
			}
		}
		frontier = next
	}
	return distances, ctx.Err()
}

// Stream one route at a time. Strictly descending distance rules out cycles.
func Enumerate(ctx context.Context, start board.Board, distances map[board.Board]int, emit func(string)) error {
	depth, ok := distances[start]
	if !ok {
		return ErrBeyondDepth
	}
	path := make([]byte, depth)
	var walk func(board.Board, int) error
	walk = func(current board.Board, left int) error {
		if err := ctx.Err(); err != nil {
			return err
		}
		if left == 0 {
			emit(string(path))
			return nil
		}
		blank := current.Blank()
		for _, move := range board.Moves(blank) {
			child := current.Slide(blank, move.To)
			distance, known := distances[child]
			if !known || distance != left-1 {
				continue
			}
			path[depth-left] = move.Letter
			if err := walk(child, left-1); err != nil {
				return err
			}
		}
		return nil
	}
	return walk(start, depth)
}
