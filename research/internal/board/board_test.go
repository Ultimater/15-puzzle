package board

import "testing"

func TestInvalidBoards(t *testing.T) {
	for _, text := range []string{"", "123456789abcdef1", "123456789abcdefz", "123456789abcdef00"} {
		if _, err := Parse(text); err == nil {
			t.Fatal(text)
		}
	}
}

func TestSlideBoundaries(t *testing.T) {
	goal, err := Parse(Standard)
	if err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{"D", "UUUR", "R", "X", "LLLL"} {
		if _, err := goal.Replay(path); err == nil {
			t.Fatal(path)
		}
	}
	end, err := goal.Replay("ULRD")
	if err != nil || end != goal {
		t.Fatal(end, err)
	}
}
