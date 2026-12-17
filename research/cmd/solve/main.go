package main

import (
	"context"
	"fmt"
	"puzzle/research/internal/cli"
	"puzzle/research/internal/search"
	"time"
)

func main() {
	position := cli.Position()
	cli.Run(func(ctx context.Context) error {
		start, goal, err := position()
		if err != nil {
			return err
		}
		begin := time.Now()
		result, err := search.Solve(ctx, start, goal)
		if err != nil {
			return err
		}
		end, err := start.Replay(result.Route)
		if err != nil || end != goal {
			return fmt.Errorf("solution failed replay")
		}
		fmt.Printf("%s → %s\n%d moves: %s\n%d visits in %s\n", start, goal, len(result.Route), result.Route, result.Visits, time.Since(begin))
		return nil
	})
}
