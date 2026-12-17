// Package board defines a row-major permutation. Zero represents the blank.
package board

import (
	"fmt"
	"strings"
)

type Board [16]byte

const Standard = "123456789abcdef0"
const symbols = "0123456789abcdef"

func Parse(text string) (Board, error) {
	var result Board
	if len(text) != 16 {
		return result, fmt.Errorf("expected 16 hexadecimal cells")
	}
	var seen [16]bool
	for cell, symbol := range strings.ToLower(text) {
		tile := strings.IndexRune(symbols, symbol)
		if tile < 0 || seen[tile] {
			return Board{}, fmt.Errorf("invalid or repeated tile at cell %d", cell)
		}
		seen[tile] = true
		result[cell] = byte(tile)
	}
	return result, nil
}

func (b Board) String() string {
	var text [16]byte
	for i, tile := range b {
		text[i] = symbols[tile]
	}
	return string(text[:])
}

func (b Board) Blank() int {
	for i, tile := range b {
		if tile == 0 {
			return i
		}
	}
	panic("invalid board")
}

// On an even-width board a vertical move crosses three numbered tiles
// and changes the blank row. Their combined parity stays constant.
func (b Board) Parity() int {
	total := b.Blank() / 4
	for i, tile := range b {
		if tile == 0 {
			continue
		}
		for _, previous := range b[:i] {
			if previous > tile {
				total++
			}
		}
	}
	return total % 2
}
