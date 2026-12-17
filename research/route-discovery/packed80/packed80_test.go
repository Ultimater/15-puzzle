package packed80

import (
	"bytes"
	"compress/gzip"
	"io"
	"os"
	"strings"
	"testing"
)

func TestSeedMatchesRepository(t *testing.T) {
	input, err := os.ReadFile("../../../data/routes.txt")
	if err != nil {
		t.Fatal(err)
	}
	reader, err := gzip.NewReader(bytes.NewReader(packed))
	if err != nil {
		t.Fatal(err)
	}
	defer reader.Close()
	payload, err := io.ReadAll(reader)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Join(strings.Fields(string(input)), "") != string(payload) {
		t.Fatal("seed differs from routes.txt")
	}
}

func TestExpansion(t *testing.T) {
	starts := Boards()
	if len(starts) != 17 {
		t.Fatal(len(starts))
	}
	seen := make(map[string]bool)
	for _, board := range starts {
		for _, path := range Words(board) {
			if seen[path] {
				t.Fatal("duplicate path", path)
			}
			seen[path] = true
			if start([]byte(path)) != board {
				t.Fatal("wrong start", board)
			}
		}
	}
	if len(seen) != 31220 {
		t.Fatal(len(seen))
	}
}
