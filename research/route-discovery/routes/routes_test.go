package routes

import (
	"encoding/json"
	"os"
	"reflect"
	"strings"
	"testing"
)

func TestTextFormat(t *testing.T) {
	row := strings.Repeat("URDL", 20)
	paths, err := Read(strings.NewReader(row + "\r\n" + row))
	if err != nil || len(paths) != 2 {
		t.Fatal(paths, err)
	}
	for _, bad := range []string{"", row[:79], row + "U", row[:79] + "X", row + "\n\n" + row} {
		if _, err := Read(strings.NewReader(bad)); err == nil {
			t.Error("accepted malformed input", bad)
		}
	}
}

func TestUndo(t *testing.T) {
	start, ok := StartingBoard("R")
	if !ok || start != "123456789abcde0f" {
		t.Fatal(start)
	}
	if _, ok := StartingBoard("L"); ok {
		t.Fatal("wrapped past right edge")
	}
}

func TestArchive(t *testing.T) {
	file, err := os.Open("../../../data/routes.txt")
	if err != nil {
		t.Fatal(err)
	}
	defer file.Close()
	paths, err := Read(file)
	if err != nil {
		t.Fatal(err)
	}
	if len(paths) != 7805 {
		t.Fatal(len(paths))
	}
	seen := map[string]bool{}
	starts := map[string]bool{}
	for _, path := range paths {
		for _, variant := range Variants(path) {
			if seen[variant] {
				t.Fatal("duplicate", variant)
			}
			seen[variant] = true
			board, legal := StartingBoard(variant)
			if !legal {
				t.Fatal("illegal route", variant)
			}
			starts[board] = true
		}
	}
	if len(seen) != 31220 {
		t.Fatal(len(seen))
	}
	if !reflect.DeepEqual(starts, standardStarts(t)) {
		t.Fatal("starting boards differ from diameter.json")
	}
}

func standardStarts(t *testing.T) map[string]bool {
	t.Helper()
	data, err := os.ReadFile("../../../data/diameter.json")
	if err != nil {
		t.Fatal(err)
	}
	var records [][3]json.RawMessage
	if err := json.Unmarshal(data, &records); err != nil {
		t.Fatal(err)
	}
	boards := map[string]bool{}
	for _, record := range records {
		if string(record[0]) != "15" {
			continue
		}
		var board string
		if err := json.Unmarshal(record[1], &board); err != nil {
			t.Fatal(err)
		}
		boards[board] = true
	}
	return boards
}
