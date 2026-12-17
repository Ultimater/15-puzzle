// Package batch runs independent puzzles with bounded concurrency.
package batch

import (
	"context"
	"fmt"
	"puzzle/research/internal/board"
	"puzzle/research/internal/search"
	"sync"
	"time"
)

type Puzzle struct{ Start, Goal board.Board }
type Measurement struct {
	Start        string
	Goal         string
	Route        string
	Visits       uint64
	Milliseconds float64
}

func measure(ctx context.Context, p Puzzle) (Measurement, error) {
	begin := time.Now()
	result, err := search.Solve(ctx, p.Start, p.Goal)
	elapsed := time.Since(begin)
	if err != nil {
		return Measurement{}, err
	}
	end, err := p.Start.Replay(result.Route)
	if err != nil || end != p.Goal {
		return Measurement{}, fmt.Errorf("failed replay for %s", p.Start)
	}
	return Measurement{p.Start.String(), p.Goal.String(), result.Route, result.Visits, float64(elapsed) / 1e6}, nil
}

// Each index is dispatched once. Workers can finish out of order while
// writing separate slots. The caller reads them only after Wait returns.
func Run(parent context.Context, puzzles []Puzzle, workers int) ([]Measurement, error) {
	if workers < 1 {
		return nil, fmt.Errorf("workers must be positive")
	}
	ctx, cancel := context.WithCancelCause(parent)
	defer cancel(nil)
	jobs := make(chan int)
	results := make([]Measurement, len(puzzles))
	var group sync.WaitGroup
	for i := 0; i < min(workers, len(puzzles)); i++ {
		group.Add(1)
		go func() {
			defer group.Done()
			for index := range jobs {
				result, err := measure(ctx, puzzles[index])
				if err != nil {
					cancel(err)
					return
				}
				results[index] = result
			}
		}()
	}
dispatch:
	for index := range puzzles {
		select {
		case <-ctx.Done():
			break dispatch
		case jobs <- index:
		}
	}
	close(jobs)
	group.Wait()
	if err := context.Cause(ctx); err != nil {
		return nil, err
	}
	return results, nil
}
