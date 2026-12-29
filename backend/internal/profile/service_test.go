package profile

import (
	"testing"
	"time"
)

type mockProfileRepo struct {
	profiles map[string]*Profile
	deleted  map[string]bool
}

func newMockProfileRepo() *mockProfileRepo {
	return &mockProfileRepo{
		profiles: make(map[string]*Profile),
		deleted:  make(map[string]bool),
	}
}

func (m *mockProfileRepo) GetOrCreate(userID string) (*Profile, error) {
	if p, ok := m.profiles[userID]; ok {
		copyP := *p
		return &copyP, nil
	}
	p := &Profile{
		ID:				userID,
		Timezone:		"Asia/Jakarta",
		Theme:			"calm",
		DefaultFocusMinutes: 25,
		NotificationsEnabled: true,
	}
	m.profiles[userID] = p
	copyP := *p
	return &copyP, nil
}

func (m *mockProfileRepo) Update(p *Profile) error {
	copyP := *p
	m.profiles[p.ID] = &copyP
	return nil
}

func (m *mockProfileRepo) ExportUserData(userID string) (*UserDataExport, error) {
	p, _ := m.GetOrCreate(userID)
	return &UserDataExport{
		ExportedAt:			time.Now().UTC(),
		Profile:			p,
		Tasks:				[]ExportTask{},
		FocusSessions: []ExportFocusSession{},
		Reflections:   []ExportReflection{},
	}, nil
}

func (m *mockProfileRepo) DeleteUserData(userID string) error {
	delete(m.profiles, userID)
	m.deleted[userID] = true
	return nil
}

func TestProfile_UpdateValidationAndSuccess(t *testing.T) {
	repo := newMockProfileRepo()
	svc := NewService(repo)

	name := "Satria"
	mins := 50
	theme := "calm"
	updated, err := svc.UpdateProfile("user-1", UpdateProfileInput{
		DisplayName:         &name,
		DefaultFocusMinutes: &mins,
		Theme:               &theme,
	})
	if err != nil {
		t.Fatalf("seharusnya sukses update profil: %v", err)
	}
	if updated.DisplayName != "Satria" || updated.DefaultFocusMinutes != 50 {
		t.Fatalf("hasil update tidak sesuai: %+v", updated)
	}

	invalidMins := 0
	if _, err := svc.UpdateProfile("user-1", UpdateProfileInput{DefaultFocusMinutes: &invalidMins}); err == nil {
		t.Fatal("durasi fokus 0 seharusnya ditolak")
	}

	invalidTheme := "neon_dark"
	if _, err := svc.UpdateProfile("user-1", UpdateProfileInput{Theme: &invalidTheme}); err == nil {
		t.Fatal("tema tidak dikenal seharusnya ditolak")
	}
}

func TestProfile_ExportAndDelete(t *testing.T) {
	repo := newMockProfileRepo()
	svc := NewService(repo)

	exp, err := svc.ExportMyData("user-1")
	if err != nil || exp.Profile == nil || exp.Profile.ID != "user-1" {
		t.Fatalf("gagal export data: %v", err)
	}

	if err := svc.DeleteMyData("user-1"); err != nil {
		t.Fatalf("gagal delete data: %v", err)
	}
	if !repo.deleted["user-1"] {
		t.Fatal("user-1 seharusnya tercatat dihapus")
	}
}