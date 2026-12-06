package courts

import (
	"testing"
	"time"
)

func TestOpeningHoursContainsSlot(t *testing.T) {
	hours := OpeningHours{
		"monday": {
			{Open: "09:00", Close: "12:30"},
			{Open: "13:15", Close: "24:00"},
		},
		"tuesday": {{Open: "23:00", Close: "24:00"}},
		"sunday":  {{Open: "00:00", Close: "04:00"}},
	}
	tests := []struct {
		name, zone, start, end string
		want                   bool
	}{
		{"local morning", "Europe/Moscow", "2026-12-07T06:00:00Z", "2026-12-07T07:00:00Z", true},
		{"second interval anchors slot grid", "Europe/Moscow", "2026-12-07T13:15:00+03:00", "2026-12-07T14:15:00+03:00", true},
		{"off grid", "Europe/Moscow", "2026-12-07T13:30:00+03:00", "2026-12-07T14:30:00+03:00", false},
		{"crosses into break", "Europe/Moscow", "2026-12-07T12:00:00+03:00", "2026-12-07T13:00:00+03:00", false},
		{"end at midnight", "Europe/Moscow", "2026-12-08T23:00:00+03:00", "2026-12-09T00:00:00+03:00", true},
		{"clock skips an hour", "America/New_York", "2026-03-08T01:00:00-05:00", "2026-03-08T03:00:00-04:00", false},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			start, err := time.Parse(time.RFC3339, test.start)
			if err != nil {
				t.Fatal(err)
			}
			end, err := time.Parse(time.RFC3339, test.end)
			if err != nil {
				t.Fatal(err)
			}
			got, err := hours.ContainsSlot(test.zone, 60, start, end)
			if err != nil || got != test.want {
				t.Fatalf("ContainsSlot() = %v, %v; want %v", got, err, test.want)
			}
		})
	}
}

func TestSplitInterval(t *testing.T) {
	slots := splitInterval(openingInterval{Open: "09:00", Close: "12:30"}, 60)

	if len(slots) != 3 {
		t.Fatalf("получили %d слотов, ожидали 3", len(slots))
	}

	if slots[2].start != 660 || slots[2].end != 720 {
		t.Fatalf("последний слот = %+v, ожидали 11:00–12:00", slots[2])
	}
}

func TestSlotsForDate(t *testing.T) {
	hours := OpeningHours{
		"monday": {
			{Open: "09:00", Close: "11:30"},
			{Open: "13:15", Close: "14:15"},
		},
	}

	slots, err := hours.SlotsForDate("2026-12-07", "Europe/Moscow", 60)
	if err != nil {
		t.Fatal(err)
	}

	want := []string{"09:00–10:00", "10:00–11:00", "13:15–14:15"}
	if len(slots) != len(want) {
		t.Fatalf("получили %d слотов, ожидали %d", len(slots), len(want))
	}

	for i, slot := range slots {
		got := slot.Start.Format("15:04") + "–" + slot.End.Format("15:04")
		if got != want[i] {
			t.Errorf("слот %d: получили %s, ожидали %s", i+1, got, want[i])
		}
	}

	closedDaySlots, err := hours.SlotsForDate("2026-12-08", "Europe/Moscow", 60)
	if err != nil {
		t.Fatal(err)
	}
	if len(closedDaySlots) != 0 {
		t.Errorf("в закрытый день получили %d слотов, ожидали 0", len(closedDaySlots))
	}
}
