// Package packed80 recovers all shortest blank words for the 17 diameter
// starts of the standard 15-puzzle, from one witness per symmetry orbit.
package packed80

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"io"
	"sort"
	"sync"
)

const (
	goal            = "123456789abcdef0"
	length          = 80
	representatives = 7805
)

// Every representative is an 80-byte direction string. The starting board
// is implicit: undo the slides at the standard numbered goal.
//
//go:embed routes.gz
var packed []byte

var once sync.Once
var routes map[string][]string
var rank = [256]byte{'U': 0, 'R': 1, 'D': 2, 'L': 3}
var transpose = [256]byte{'U': 'L', 'L': 'U', 'R': 'D', 'D': 'R'}

func earlier(a, b string) bool {
	for i := 0; i < length; i++ {
		if a[i] != b[i] {
			return rank[a[i]] < rank[b[i]]
		}
	}
	return false
}

// start reconstructs the board uniquely from its solution.
func start(w []byte) string {
	cells := []byte(goal)
	z := 15
	for i := length - 1; i >= 0; i-- {
		y := z
		switch w[i] {
		case 'U':
			y += 4
		case 'R':
			y--
		case 'D':
			y -= 4
		case 'L':
			y++
		default:
			panic("packed80: invalid direction")
		}
		if y < 0 || y >= 16 || (z/4 != y/4 && z%4 != y%4) {
			panic("packed80: illegal slide")
		}
		cells[z], cells[y] = cells[y], cells[z]
		z = y
	}
	if z != 0 {
		panic("packed80: wrong initial blank")
	}
	return string(cells)
}

func unpack() {
	z, err := gzip.NewReader(bytes.NewReader(packed))
	if err != nil {
		panic(err)
	}
	raw, err := io.ReadAll(z)
	if err != nil {
		panic(err)
	}
	if err = z.Close(); err != nil {
		panic(err)
	}
	if len(raw) != length*representatives {
		panic("packed80: unexpected archive size")
	}
	routes = make(map[string][]string, 17)
	var reversed, transposed, both [length]byte
	for len(raw) > 0 {
		word := raw[:length]
		raw = raw[length:]
		for i, c := range word {
			reversed[length-1-i] = c
			transposed[i] = transpose[c]
			both[length-1-i] = transpose[c]
		}
		for _, w := range [][]byte{word, reversed[:], transposed[:], both[:]} {
			b := start(w)
			routes[b] = append(routes[b], string(w))
		}
	}
	if len(routes) != 17 {
		panic("packed80: unexpected number of starts")
	}
	for _, words := range routes {
		sort.Slice(words, func(i, j int) bool { return earlier(words[i], words[j]) })
	}
}

// Words returns an independent slice of all shortest blank words in U,R,D,L
// lexicographic order. A board is a lowercase row-major hexadecimal string
// with 0 marking the blank. Other inputs return nil.
func Words(board string) []string {
	if len(board) != 16 || board[0] != '0' {
		return nil
	}
	once.Do(unpack)
	return append([]string(nil), routes[board]...)
}

// Boards returns the 17 starts in ascending hexadecimal order.
func Boards() []string {
	once.Do(unpack)
	boards := make([]string, 0, len(routes))
	for b := range routes {
		boards = append(boards, b)
	}
	sort.Strings(boards)
	return boards
}
