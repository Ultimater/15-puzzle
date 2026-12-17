// Package heuristic counts the minimum vertical and horizontal work separately.
package heuristic

import "sync"

// For a row projection, count[current row][goal row] counts numbered
// tiles. Within a row their order is forgotten. Columns work identically.
type projection struct {
	count [4][4]byte
	blank int
}

func finished(blank int) projection {
	state := projection{blank: blank}
	for line := 0; line < 4; line++ {
		state.count[line][line] = 4
	}
	state.count[blank][blank]--
	return state
}

type entry struct {
	distance int
	// Index 0 takes a tile from the preceding line, 1 from the following.
	next [2][4]int
}

type table struct {
	index   map[projection]int
	entries []entry
}

// Breadth-first traversal from the goal assigns the exact distance in
// this relaxed puzzle. Only the goal blank's line affects the table.
func build(blank int) *table {
	root := finished(blank)
	t := &table{index: map[projection]int{root: 0}, entries: []entry{{}}}
	queue := []projection{root}
	for id := 0; id < len(queue); id++ {
		state := queue[id]
		for side, source := range []int{state.blank - 1, state.blank + 1} {
			if source < 0 || source >= 4 {
				continue
			}
			for home, count := range state.count[source] {
				if count == 0 {
					continue
				}
				child := state
				child.blank = source
				child.count[source][home]--
				child.count[state.blank][home]++
				next, known := t.index[child]
				if !known {
					next = len(queue)
					t.index[child] = next
					queue = append(queue, child)
					t.entries = append(t.entries, entry{distance: t.entries[id].distance + 1})
				}
				t.entries[id].next[side][home] = next
			}
		}
	}
	return t
}

var tables [4]struct {
	once sync.Once
	data *table
}

func lookup(blank int) *table {
	slot := &tables[blank]
	slot.once.Do(func() { slot.data = build(blank) })
	return slot.data
}
