package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"puzzle/research/internal/batch"
	"puzzle/research/internal/board"
	"puzzle/research/internal/cli"
	"runtime"
	"sort"
	"time"
)

func main() {
	workers := flag.Int("workers", runtime.GOMAXPROCS(0), "concurrent independent searches")
	count := flag.Int("count", 100, "number of scrambles")
	slides := flag.Int("slides", 30, "random moves per scramble")
	seed := flag.Int64("seed", 15, "repeatable random seed")
	raw := flag.Bool("json", false, "emit individual results in input order")
	cli.Run(func(ctx context.Context) error {
		if *count < 1 || *count > 100000 || *slides < 0 || *slides > 100 || *workers < 1 || *workers > 1024 {
			return fmt.Errorf("expected 1–100000 boards, 0–100 slides and 1–1024 workers")
		}
		goal, err := board.Parse(board.Standard)
		if err != nil {
			return err
		}
		samples := batch.Samples(goal, *count, *slides, *seed)
		begin := time.Now()
		results, err := batch.Run(ctx, samples, *workers)
		if err != nil {
			return err
		}
		elapsed := time.Since(begin)
		if *raw {
			return json.NewEncoder(os.Stdout).Encode(results)
		}
		report(results, elapsed)
		return nil
	})
}

func report(results []batch.Measurement, elapsed time.Duration) {
	var visits uint64
	times := make([]float64, len(results))
	for i, row := range results {
		visits += row.Visits
		times[i] = row.Milliseconds
	}
	sort.Float64s(times)
	fmt.Printf("%d boards in %s, %.1f boards/sec, %d visits\n", len(results), elapsed, float64(len(results))/elapsed.Seconds(), visits)
	fmt.Printf("Per solve: p50 %.3f ms, p95 %.3f ms, max %.3f ms\n", times[(len(times)-1)/2], times[(95*len(times)-1)/100], times[len(times)-1])
}
