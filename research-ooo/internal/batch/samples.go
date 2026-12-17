package batch

import (
	"math/rand"
	"puzzle/research/internal/board"
)

// Scramble length is an upper bound. Random walks can revisit positions.
func Samples(goal board.Board, count, slides int, seed int64) []Puzzle {
	rng := rand.New(rand.NewSource(seed))
	puzzles := make([]Puzzle, count)
	for i := range puzzles {
		current := goal
		previous := -1
		for n := 0; n < slides; n++ {
			blank := current.Blank()
			choices := board.Moves(blank)
			next := previous
			for next == previous {
				next = choices[rng.Intn(len(choices))].To
			}
			current = current.Slide(blank, next)
			previous = blank
		}
		puzzles[i] = Puzzle{current, goal}
	}
	return puzzles
}
