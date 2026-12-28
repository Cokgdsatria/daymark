package reflection

import (
	"testing"
	"time"
)

type mockReflectionRepo struct {
	data map[string]*Reflection
}

func newMockReflectionRepo() *mockReflectionRepo {
	return &mockReflectionRepo{data: make(map[string]*Reflection)}
}

func (m *mockReflectionRepo) GetByDate(userID string, date time.Time)(*Reflection, error) {
	key := userID + ":" + date.Format("2006-01-02")
	r, ok := m.data[key]
	if !ok {
		return nil, nil
	}
	copyR := *r
	return &copyR, nil
}

func (m *mockReflectionRepo) GetByDateRange(userID string, from, to time.Time) ([]Reflection, error) {
	var result []Reflection
	for _, r := range m.data {
		if r.UserID != userID {
			continue
		}
		d := r.ReflectionDate.Format("2006-01-02")
		if d >= from.Format("2006-01-02") && d <= to.Format("2006-01-02") {
			result = append(result, *r)
		}
	}
	return result, nil
}

func (m *mockReflectionRepo) Upsert(r *Reflection) error {
	key := r.UserID + ":" + r.ReflectionDate.Format("2006-01-02")
	copyR := *r
	m.data[key] = &copyR
	return nil
}

func strPtr(s string) *string {return &s}

func TestReflection_DraftAndPartialUpsert(t *testing.T) {
	repo := newMockReflectionRepo()
	svc := NewService(repo)
	date := time.Date(2026, 11, 27, 14, 30, 0, 0, time.UTC)

	// 1. Belum ada refleksi -> kembalikan draft kosong
	draft, err := svc.GetReflectionByDate("user-1", date)
	if err != nil {
		t.Fatalf("error ambil draft: %v", err)
	}
	if draft.WentWell != nil || draft.FeltHeavy != nil || draft.AdjustTomorrow != nil {
		t.Fatal("draft kosong seharusnya memiliki field nil")
	}

	// 2. Simpan parsial hanya went_well (BR-08)
	saved1, err := svc.SaveReflection("user-1", date, strPtr("Fokus belajar Go"), nil, nil)
	if err != nil || saved1.WentWell == nil || *saved1.WentWell != "Fokus belajar Go" {
		t.Fatalf("gagal simpan parsial pertama: %v", err)
	}

	// 3. Edit lagi hanya felt_heavy -> went_well lama TIDAK boleh terhapus
	saved2, err := svc.SaveReflection("user-1", date, nil, strPtr("Agak lelah"), nil)
	if err != nil {
		t.Fatalf("gagal upsert kedua: %v", err)
	}
	if saved2.WentWell == nil || *saved2.WentWell != "Fokus belajar Go" {
		t.Fatal("went_well sebelumnya ikut tertimpa saat partial update")
	}
	if saved2.FeltHeavy == nil || *saved2.FeltHeavy != "Agak lelah" {
		t.Fatal("felt_heavy tidak tersimpan")
	}
}

func TestReflection_GetByDateRange(t *testing.T) {
	repo := newMockReflectionRepo()
	svc := NewService(repo)
	d1 := time.Date(2026, 12, 21, 0, 0, 0, 0, time.UTC)
	d2 := time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC)

	_, _ = svc.SaveReflection("user-1", d1, strPtr("Mulai fokus"), nil, nil)
	_, _ = svc.SaveReflection("user-1", d2, strPtr("Istirahat cukup"), nil, nil)

	list, err := svc.GetReflectionsByDateRange("user-1", d1, d2)
	if err != nil || len(list) != 2 {
		t.Fatalf("diharapkan 2 refleksi, dapat %d (err: %v)", len(list), err)
	}

	// Rentang > 31 hari harus ditolak
	_, errRange := svc.GetReflectionsByDateRange("user-1", d1, d1.AddDate(0, 0, 40))
	if errRange == nil {
		t.Fatal("seharusnya menolak rentang lebih dari 31 hari")
	}
}