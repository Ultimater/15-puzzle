// Package search solves without reading any archived paths.
package search

import (
	"context"
	"errors"
	"puzzle/research/internal/board"
	"puzzle/research/internal/search/heuristic"
)

var ErrUnreachable = errors.New("start and goal have different parity")

type Result struct {
	Route  string
	Visits uint64
}

func Solve(ctx context.Context, start, goal board.Board) (Result, error) {
	if err := ctx.Err(); err != nil {
		return Result{}, err
	}
	if start.Parity() != goal.Parity() {
		return Result{}, ErrUnreachable
	}
	if start == goal {
		return Result{}, nil
	}
	estimate, initial := heuristic.New(start, goal)
	run := traversal{ctx: ctx, estimate: estimate, goal: goal}
	// Each slide flips the blank's checkerboard color. Once a depth
	// fails, the next possible solution is at least two slides longer.
	for limit := estimate.Minimum(initial); ; limit += 2 {
		run.path = make([]byte, limit)
		if run.visit(start, initial, start.Blank(), -1, 0) {
			return Result{Route: string(run.path), Visits: run.visits}, nil
		}
		if err := ctx.Err(); err != nil {
			return Result{}, err
		}
	}
}
