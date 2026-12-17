// Package cli owns flags, process signals and time limits.
package cli

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"puzzle/research/internal/board"
	"time"
)

func Run(task func(context.Context) error) {
	timeout := flag.Duration("timeout", 30*time.Second, "total time limit, for example 2m")
	flag.Parse()
	if flag.NArg() != 0 || *timeout <= 0 {
		flag.Usage()
		os.Exit(2)
	}
	parent, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	ctx, cancel := context.WithTimeout(parent, *timeout)
	err := task(ctx)
	cancel()
	stop()
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func Position() func() (board.Board, board.Board, error) {
	initial := flag.String("board", "063427b85dcfa9e1", "start in row-major hexadecimal")
	target := flag.String("goal", board.Standard, "target in row-major hexadecimal")
	return func() (board.Board, board.Board, error) {
		start, err := board.Parse(*initial)
		if err != nil {
			return start, board.Board{}, err
		}
		goal, err := board.Parse(*target)
		return start, goal, err
	}
}
