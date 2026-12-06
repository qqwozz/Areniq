package courts

import (
	"fmt"
	"regexp"
	"strconv"
	"time"
	_ "time/tzdata"
)

var (
	courtIDPattern = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$`)
	clockPattern   = regexp.MustCompile(`^([01][0-9]|2[0-3]):[0-5][0-9]$`)
)

type openingInterval struct {
	Open  string `json:"open"`
	Close string `json:"close"`
}

// OpeningHours maps lowercase English weekday names to local opening intervals.
type OpeningHours map[string][]openingInterval

func ValidID(id string) bool {
	return courtIDPattern.MatchString(id)
}

func (hours OpeningHours) valid() bool {
	if hours == nil {
		return false
	}
	for day, intervals := range hours {
		switch day {
		case "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday":
		default:
			return false
		}
		previousClose := 0
		for _, interval := range intervals {
			open, openOK := minuteOfDay(interval.Open, false)
			close, closeOK := minuteOfDay(interval.Close, true)
			if !openOK || !closeOK || open < previousClose || open >= close {
				return false
			}
			previousClose = close
		}
	}
	return true
}

func minuteOfDay(clock string, closing bool) (int, bool) {
	if closing && clock == "24:00" {
		return 1440, true
	}
	if !clockPattern.MatchString(clock) {
		return 0, false
	}
	hour, _ := strconv.Atoi(clock[:2])
	minute, _ := strconv.Atoi(clock[3:])
	return hour*60 + minute, true
}

var weekdays = [...]string{"sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"}

func (hours OpeningHours) ContainsSlot(zone string, duration int, start, end time.Time) (bool, error) {
	location, err := time.LoadLocation(zone)
	if err != nil {
		return false, fmt.Errorf("load court timezone: %w", err)
	}
	if duration < 1 || duration > 1440 || end.Sub(start) != time.Duration(duration)*time.Minute {
		return false, nil
	}
	localStart, localEnd := start.In(location), end.In(location)
	if localStart.Second() != 0 || localStart.Nanosecond() != 0 {
		return false, nil
	}
	startMinute := localStart.Hour()*60 + localStart.Minute()
	endMinute := localEnd.Hour()*60 + localEnd.Minute()
	if localStart.Year() != localEnd.Year() || localStart.YearDay() != localEnd.YearDay() {
		nextDay := localStart.AddDate(0, 0, 1)
		if endMinute != 0 || localEnd.Year() != nextDay.Year() || localEnd.YearDay() != nextDay.YearDay() {
			return false, nil
		}
		endMinute = 1440
	}
	if endMinute-startMinute != duration || localEnd.Second() != 0 || localEnd.Nanosecond() != 0 {
		return false, nil
	}
	for _, interval := range hours[weekdays[localStart.Weekday()]] {
		open, openOK := minuteOfDay(interval.Open, false)
		close, closeOK := minuteOfDay(interval.Close, true)
		if openOK && closeOK && startMinute >= open && endMinute <= close && (startMinute-open)%duration == 0 {
			return true, nil
		}
	}
	return false, nil
}

type slotMinutes struct {
	start int
	end   int
}

func splitInterval(Interval openingInterval, duration int) []slotMinutes {
	open, openOK := minuteOfDay(Interval.Open, false)
	close, closeOK := minuteOfDay(Interval.Close, true)

	if !openOK || !closeOK || open >= close || duration < 1 || duration > 1440 {
		return nil
	}

	var slots []slotMinutes
	for start := open; start+duration <= close; start += duration {
		slots = append(slots, slotMinutes{
			start: start,
			end:   start + duration,
		})
	}

	return slots
}

type Slot struct {
	Start time.Time
	End   time.Time
}

func (hours OpeningHours) SlotsForDate(date, zone string, duration int) ([]Slot, error) {
	location, err := time.LoadLocation(zone)
	if err != nil {
		return nil, fmt.Errorf("load court timezone: %w", err)
	}

	day, err := time.ParseInLocation(time.DateOnly, date, location)
	if err != nil {
		return nil, fmt.Errorf("parse schedule date: %w", err)
	}

	weekday := weekdays[day.Weekday()]
	slots := make([]Slot, 0)

	for _, interval := range hours[weekday] {
		for _, minutes := range splitInterval(interval, duration) {
			start := time.Date(day.Year(), day.Month(), day.Day(), 0, minutes.start, 0, 0, location)
			end := time.Date(day.Year(), day.Month(), day.Day(), 0, minutes.end, 0, 0, location)

			if start.Hour()*60+start.Minute() != minutes.start {
				continue
			}

			valid, err := hours.ContainsSlot(zone, duration, start, end)
			if err != nil {
				return nil, err
			}
			if valid {
				slots = append(slots, Slot{Start: start, End: end})
			}
		}
	}

	return slots, nil
}
