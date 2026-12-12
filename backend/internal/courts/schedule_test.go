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

	want := []slotMinutes{{540, 600}, {600, 660}, {660, 720}}
	if len(slots) != len(want) {
		t.Fatalf("слоты = %+v, ожидали %+v", slots, want)
	}
	for i, slot := range slots {
		if slot != want[i] {
			t.Errorf("слот %d = %+v, ожидали %+v", i, slot, want[i])
		}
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

	assertSlotTimes(t, slots, 60, []string{
		"2026-12-07T06:00:00Z", "2026-12-07T07:00:00Z", "2026-12-07T10:15:00Z",
	})

	closedDaySlots, err := hours.SlotsForDate("2026-12-08", "Europe/Moscow", 60)
	if err != nil {
		t.Fatal(err)
	}
	if len(closedDaySlots) != 0 {
		t.Errorf("в закрытый день получили %d слотов, ожидали 0", len(closedDaySlots))
	}
}

func TestSlotsForDateOnClockChanges(t *testing.T) {
	tests := []struct {
		name     string
		date     string
		zone     string
		hours    OpeningHours
		expected []string
	}{
		{
			name:     "repeated hour",
			date:     "2027-10-31",
			zone:     "Europe/Berlin",
			hours:    OpeningHours{"sunday": {{Open: "02:00", Close: "03:00"}}},
			expected: []string{"2027-10-31T00:00:00Z", "2027-10-31T01:00:00Z", "2027-10-31T01:30:00Z"},
		},
		{
			name:     "skipped hour",
			date:     "2027-03-28",
			zone:     "Europe/Berlin",
			hours:    OpeningHours{"sunday": {{Open: "01:00", Close: "04:00"}}},
			expected: []string{"2027-03-28T00:00:00Z", "2027-03-28T01:00:00Z", "2027-03-28T01:30:00Z"},
		},
		{
			name: "skipped date",
			date: "2011-12-30",
			zone: "Pacific/Apia",
			hours: OpeningHours{
				"thursday": {{Open: "10:00", Close: "11:00"}},
				"friday":   {{Open: "10:00", Close: "11:00"}},
				"saturday": {{Open: "10:00", Close: "11:00"}},
			},
		},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			const duration = 30
			slots, err := test.hours.SlotsForDate(test.date, test.zone, duration)
			if err != nil {
				t.Fatal(err)
			}
			assertSlotTimes(t, slots, duration, test.expected)
			for _, slot := range slots {
				valid, err := test.hours.ContainsSlot(test.zone, duration, slot.Start, slot.End)
				if err != nil || !valid {
					t.Errorf("бронирование отклоняет слот %+v: %v", slot, err)
				}
			}
		})
	}
}

func assertSlotTimes(t *testing.T, slots []Slot, duration int, starts []string) {
	t.Helper()
	if len(slots) != len(starts) {
		t.Fatalf("слоты = %+v, ожидаемое начало слотов = %v", slots, starts)
	}
	for i, slot := range slots {
		start, err := time.Parse(time.RFC3339, starts[i])
		if err != nil {
			t.Fatal(err)
		}
		end := start.Add(time.Duration(duration) * time.Minute)
		if !slot.Start.Equal(start) || !slot.End.Equal(end) {
			t.Errorf("слот %d = %v–%v, ожидали %v–%v", i+1, slot.Start, slot.End, start, end)
		}
	}
}
