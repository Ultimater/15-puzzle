// Package routes checks the text archive independently of the web solver.
package routes

import (
	"bufio"
	"fmt"
	"io"
	"strings"
)

func Read(input io.Reader) ([]string, error) {
	scanner := bufio.NewScanner(input)
	var paths []string
	for scanner.Scan() {
		path := scanner.Text()
		if len(path) != 80 || strings.Trim(path, "URDL") != "" {
			return nil, fmt.Errorf("line %d must contain 80 moves from URDL", len(paths)+1)
		}
		paths = append(paths, path)
	}
	if err := scanner.Err(); err != nil {
		return nil, err
	}
	if len(paths) == 0 {
		return nil, fmt.Errorf("empty route list")
	}
	return paths, nil
}
