package routes

import "strings"

const goal = "123456789abcdef0"

var reflectAcrossDiagonal = strings.NewReplacer("U", "L", "L", "U", "R", "D", "D", "R")

func reverse(path string) string {
	letters := []byte(path)
	for left, right := 0, len(letters)-1; left < right; left, right = left+1, right-1 {
		letters[left], letters[right] = letters[right], letters[left]
	}
	return string(letters)
}

// Reversal here changes the order only. Recovering a start also inverts each move.
func Variants(path string) []string {
	mirror := reflectAcrossDiagonal.Replace(path)
	return []string{path, reverse(path), mirror, reverse(mirror)}
}

func previousBlank(blank int, move byte) (int, bool) {
	switch move {
	case 'U':
		return blank + 4, blank < 12
	case 'D':
		return blank - 4, blank >= 4
	case 'L':
		return blank + 1, blank%4 != 3
	case 'R':
		return blank - 1, blank%4 != 0
	}
	return blank, false
}

func StartingBoard(path string) (string, bool) {
	tiles := []byte(goal)
	blank := 15
	for index := len(path) - 1; index >= 0; index-- {
		previous, legal := previousBlank(blank, path[index])
		if !legal {
			return "", false
		}
		tiles[blank], tiles[previous] = tiles[previous], tiles[blank]
		blank = previous
	}
	return string(tiles), true
}
