package heuristic

import "puzzle/research/internal/board"

type axis struct {
	data *table
	home [16]int
}
type Estimate struct{ rows, columns axis }
type State struct{ rowID, columnID int }

func project(start, goal board.Board, line func(int) int) (axis, int) {
	a := axis{data: lookup(line(goal.Blank()))}
	for cell, tile := range goal {
		a.home[tile] = line(cell)
	}
	state := projection{blank: line(start.Blank())}
	for cell, tile := range start {
		if tile != 0 {
			state.count[line(cell)][a.home[tile]]++
		}
	}
	id, ok := a.data.index[state]
	if !ok {
		panic("missing projection")
	}
	return a, id
}

func New(start, goal board.Board) (Estimate, State) {
	rows, rowID := project(start, goal, func(cell int) int { return cell / 4 })
	columns, columnID := project(start, goal, func(cell int) int { return cell % 4 })
	return Estimate{rows, columns}, State{rowID, columnID}
}

// Each slide pays for exactly one axis. Adding the relaxed distances
// cannot charge a slide twice.
func (e *Estimate) Minimum(s State) int {
	return e.rows.data.entries[s.rowID].distance + e.columns.data.entries[s.columnID].distance
}

func (e *Estimate) After(s State, blank, source int, tile byte) State {
	side := 0
	if source > blank {
		side = 1
	}
	if blank/4 == source/4 {
		column := e.columns.home[tile]
		s.columnID = e.columns.data.entries[s.columnID].next[side][column]
	} else {
		row := e.rows.home[tile]
		s.rowID = e.rows.data.entries[s.rowID].next[side][row]
	}
	return s
}
