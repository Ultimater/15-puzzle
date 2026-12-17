package board

import "fmt"

type Move struct {
	Letter byte
	To     int
}

// Fixed-size boards can share one immutable adjacency table.
var neighbors = buildNeighbors()

func buildNeighbors() [16][]Move {
	var table [16][]Move
	for cell := range table {
		if cell >= 4 {
			table[cell] = append(table[cell], Move{'U', cell - 4})
		}
		if cell%4 < 3 {
			table[cell] = append(table[cell], Move{'R', cell + 1})
		}
		if cell < 12 {
			table[cell] = append(table[cell], Move{'D', cell + 4})
		}
		if cell%4 > 0 {
			table[cell] = append(table[cell], Move{'L', cell - 1})
		}
	}
	return table
}

func Moves(blank int) []Move { return neighbors[blank] }

func (b Board) Slide(blank, to int) Board {
	b[blank], b[to] = b[to], b[blank]
	return b
}

func (b Board) Replay(path string) (Board, error) {
	blank := b.Blank()
	for i := 0; i < len(path); i++ {
		next := -1
		for _, move := range Moves(blank) {
			if move.Letter == path[i] {
				next = move.To
				break
			}
		}
		if next < 0 {
			return b, fmt.Errorf("illegal slide %q at step %d", path[i], i+1)
		}
		b = b.Slide(blank, next)
		blank = next
	}
	return b, nil
}
