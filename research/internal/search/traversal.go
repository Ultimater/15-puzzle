package search

import (
	"context"
	"puzzle/research/internal/board"
	"puzzle/research/internal/search/heuristic"
)

type traversal struct {
	ctx      context.Context
	goal     board.Board
	estimate heuristic.Estimate
	path     []byte
	visits   uint64
}

// Try distance-decreasing slides first. A slide immediately followed by
// its inverse can never be necessary on a shortest path.
func (run *traversal) visit(current board.Board, state heuristic.State, blank, previous, depth int) bool {
	run.visits++
	if run.visits%1024 == 1 && run.ctx.Err() != nil {
		return false
	}
	if depth == len(run.path) {
		return current == run.goal
	}
	minimum := run.estimate.Minimum(state)
	for pass := 0; pass < 2; pass++ {
		if pass == 1 && depth+minimum+2 > len(run.path) {
			break
		}
		for _, move := range board.Moves(blank) {
			if move.To == previous {
				continue
			}
			next := run.estimate.After(state, blank, move.To, current[move.To])
			// These relaxed graphs are bipartite. Each edge changes distance by one.
			if run.estimate.Minimum(next) != minimum-1+2*pass {
				continue
			}
			run.path[depth] = move.Letter
			if run.visit(current.Slide(blank, move.To), next, move.To, blank, depth+1) {
				return true
			}
			if run.ctx.Err() != nil {
				return false
			}
		}
	}
	return false
}
