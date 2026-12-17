package main

import (
	"context"
	"flag"
	"fmt"
	"puzzle/research/internal/board"
	"puzzle/research/internal/cli"
	"puzzle/research/internal/discovery"
)

func main() {
	startText := flag.String("board", "123456789a0fdecb", "start position")
	goalText := flag.String("goal", board.Standard, "goal position")
	depth := flag.Int("depth", 10, "maximum distance, 0 to 16")
	cli.Run(func(ctx context.Context) error {
		start, err := board.Parse(*startText)
		if err != nil {
			return err
		}
		goal, err := board.Parse(*goalText)
		if err != nil {
			return err
		}
		distances, err := discovery.Distances(ctx, goal, *depth)
		if err != nil {
			return err
		}
		count := 0
		err = discovery.Enumerate(ctx, start, distances, func(route string) {
			count++
			fmt.Println(route)
		})
		if err != nil {
			return err
		}
		fmt.Printf("%d shortest routes of length %d, %d boards indexed\n", count, distances[start], len(distances))
		return nil
	})
}
