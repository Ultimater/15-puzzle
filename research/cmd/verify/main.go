package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"puzzle/research/internal/board"
	"puzzle/research/internal/cli"
	"puzzle/research/route-discovery/routes"
)

func main() {
	archive := flag.String("archive", "../data/routes.txt", "path to historical text routes")
	path := flag.String("route", "", "verify one supplied route instead of the archive")
	position := cli.Position()
	cli.Run(func(ctx context.Context) error {
		single := false
		flag.Visit(func(f *flag.Flag) {
			if f.Name == "route" {
				single = true
			}
		})
		if single {
			start, goal, err := position()
			if err != nil {
				return err
			}
			if err := check(start, goal, *path); err != nil {
				return err
			}
			fmt.Printf("Legal route to goal in %d moves\n", len(*path))
			return nil
		}
		return verifyArchive(ctx, *archive)
	})
}

func check(start, goal board.Board, path string) error {
	end, err := start.Replay(path)
	if err != nil {
		return err
	}
	if end != goal {
		return fmt.Errorf("route ends at %s, expected %s", end, goal)
	}
	return nil
}

func verifyArchive(ctx context.Context, file string) error {
	input, err := os.Open(file)
	if err != nil {
		return err
	}
	defer input.Close()
	paths, err := routes.Read(input)
	if err != nil {
		return err
	}
	goal, err := board.Parse(board.Standard)
	if err != nil {
		return err
	}
	starts := map[board.Board]bool{}
	seen := map[string]bool{}
	for i, path := range paths {
		if err := ctx.Err(); err != nil {
			return err
		}
		for _, variant := range routes.Variants(path) {
			if seen[variant] {
				return fmt.Errorf("duplicate variant at line %d", i+1)
			}
			seen[variant] = true
			text, ok := routes.StartingBoard(variant)
			if !ok {
				return fmt.Errorf("cannot undo line %d", i+1)
			}
			start, err := board.Parse(text)
			if err != nil {
				return err
			}
			if err := check(start, goal, variant); err != nil {
				return fmt.Errorf("line %d: %w", i+1, err)
			}
			starts[start] = true
		}
	}
	if len(seen) != 31220 || len(starts) != 17 {
		return fmt.Errorf("unexpected archive size: %d paths, %d starts", len(seen), len(starts))
	}
	fmt.Printf("Replayed %d distinct routes from %d starts. This checks legality, not optimality.\n", len(seen), len(starts))
	return nil
}
