package main

import (
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"strings"
	"testing"
)

// storeOneOnOne inserts a one-on-one row directly so prep tests can control
// the meeting fields the form would normally capture.
func storeOneOnOne(
	t *testing.T,
	engineerID int64,
	meetingDate, status, managerTopics, engineerTopics, sharedNotes string,
) int64 {
	t.Helper()
	result, err := db.Exec(`
		INSERT INTO one_on_ones
			(engineer_id, meeting_date, status, manager_topics, engineer_topics,
			 shared_notes)
		VALUES (?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''))`,
		engineerID, meetingDate, status, managerTopics, engineerTopics, sharedNotes)
	if err != nil {
		t.Fatal(err)
	}
	id, _ := result.LastInsertId()
	return id
}

// readOpenAIPrompt decodes the stubbed provider request body and returns the
// user message content (the assembled prompt) and system message (the
// preamble).
func readOpenAIPrompt(t *testing.T, r *http.Request) (string, string) {
	t.Helper()
	var payload struct {
		Messages []struct {
			Role    string `json:"role"`
			Content string `json:"content"`
		} `json:"messages"`
	}
	body, err := io.ReadAll(r.Body)
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		t.Fatalf("stub request body is not OpenAI-shaped: %v", err)
	}
	var userContent, systemContent string
	for _, message := range payload.Messages {
		switch message.Role {
		case "user":
			userContent = message.Content
		case "system":
			systemContent = message.Content
		}
	}
	return userContent, systemContent
}

func TestOneOnOnePrepLifecycle(t *testing.T) {
	setupTestDatabase(t)
	setAIEncryptionKey(t)
	router := newRouter()
	engineerID := insertEngineer(t)
	storeOneOnOne(t, engineerID, "2026-09-15", "completed",
		"Delegation on the release pipeline", "Wants more on-call rotation input", "Agreed on next steps for mentoring")
	storeOneOnOne(t, engineerID, "2026-12-01", "scheduled", "", "", "")
	insertNote(t, engineerID)
	storeAIProviderConfig(t, "openai", "https://api.openai.com", "gpt-test", "", "secret-key", true)

	var capturedRequest *http.Request
	withAIClient(t, stubAIProvider("openai", "## Recent Accomplishments: Shipped.", func(r *http.Request) {
		capturedRequest = r
	}))

	got := request(t, router, http.MethodPost,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses",
		[]byte(`{"provider":"openai","kind":"one_on_one_prep"}`))
	if got.Code != http.StatusCreated {
		t.Fatalf("create prep = %d %s", got.Code, got.Body.String())
	}
	var created AIAnalysis
	if err := json.Unmarshal(got.Body.Bytes(), &created); err != nil {
		t.Fatal(err)
	}
	if created.Kind != "one_on_one_prep" {
		t.Errorf("kind = %q", created.Kind)
	}

	prompt, system := readOpenAIPrompt(t, capturedRequest)
	// The prep prompt must carry the fuller 1:1 fields the insight prompt
	// omits, the scheduled meeting, and the prep section list.
	for _, want := range []string{
		"Manager topics:", "Engineer topics:", "Shared notes:",
		"Delegation on the release pipeline", "2026-12-01",
		"## Suggested Questions", "## Recent Accomplishments",
	} {
		if !strings.Contains(prompt, want) {
			t.Errorf("prompt missing %q", want)
		}
	}
	if strings.Contains(prompt, "## Strengths") {
		t.Errorf("prep prompt must not use insight sections")
	}
	if !strings.Contains(system, "one-on-one meeting") {
		t.Errorf("system preamble = %q", system)
	}

	// Kind filtering keeps prep briefs out of the insight history and back.
	filtered := request(t, router, http.MethodGet,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses?kind=one_on_one_prep", nil)
	if filtered.Code != http.StatusOK ||
		!strings.Contains(filtered.Body.String(), "one_on_one_prep") {
		t.Fatalf("prep listing = %d %s", filtered.Code, filtered.Body.String())
	}
	insights := request(t, router, http.MethodGet,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses?kind=insight", nil)
	if insights.Code != http.StatusOK ||
		strings.Contains(insights.Body.String(), "one_on_one_prep") {
		t.Fatalf("insight listing must not contain prep briefs: %s", insights.Body.String())
	}
}

func TestAIAnalysisInvalidKind(t *testing.T) {
	setupTestDatabase(t)
	setAIEncryptionKey(t)
	router := newRouter()
	engineerID := insertEngineer(t)
	storeAIProviderConfig(t, "openai", "https://api.openai.com", "gpt-test", "", "secret-key", true)

	got := request(t, router, http.MethodPost,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses",
		[]byte(`{"provider":"openai","kind":"bogus"}`))
	if got.Code != http.StatusBadRequest ||
		!strings.Contains(got.Body.String(), "Unsupported analysis kind") {
		t.Fatalf("invalid kind = %d %s", got.Code, got.Body.String())
	}
	list := request(t, router, http.MethodGet,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses", nil)
	if list.Code != http.StatusOK || strings.Contains(list.Body.String(), "bogus") {
		t.Fatalf("nothing should persist for an invalid kind: %s", list.Body.String())
	}
}

func TestAIAnalysisKindQueryValidation(t *testing.T) {
	setupTestDatabase(t)
	router := newRouter()
	engineerID := insertEngineer(t)

	got := request(t, router, http.MethodGet,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses?kind=bogus", nil)
	if got.Code != http.StatusBadRequest ||
		!strings.Contains(got.Body.String(), "Invalid analysis kind") {
		t.Fatalf("bad kind query = %d %s", got.Code, got.Body.String())
	}
}

func TestOneOnOnePrepNextMeetingSelection(t *testing.T) {
	setupTestDatabase(t)
	setAIEncryptionKey(t)
	router := newRouter()
	engineerID := insertEngineer(t)
	storeAIProviderConfig(t, "openai", "https://api.openai.com", "gpt-test", "", "secret-key", true)

	// No scheduled meeting: the prompt carries no scheduled-for clause.
	var noMeetingRequest *http.Request
	withAIClient(t, stubAIProvider("openai", "brief", func(r *http.Request) {
		noMeetingRequest = r
	}))
	got := request(t, router, http.MethodPost,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses",
		[]byte(`{"provider":"openai","kind":"one_on_one_prep"}`))
	if got.Code != http.StatusCreated {
		t.Fatalf("prep without scheduled meeting = %d %s", got.Code, got.Body.String())
	}
	prompt, _ := readOpenAIPrompt(t, noMeetingRequest)
	if strings.Contains(prompt, "scheduled for") {
		t.Errorf("no scheduled row yet prompt says: %q", prompt[:min(len(prompt), 200)])
	}

	// A scheduled meeting lands in the persona line and the evidence section.
	withAIClient(t, stubAIProvider("openai", "brief", func(r *http.Request) {
		noMeetingRequest = r
	}))
	storeOneOnOne(t, engineerID, "2030-01-15", "scheduled", "", "", "")
	got = request(t, router, http.MethodPost,
		"/api/engineers/"+strconv.FormatInt(engineerID, 10)+"/ai-analyses",
		[]byte(`{"provider":"openai","kind":"one_on_one_prep"}`))
	if got.Code != http.StatusCreated {
		t.Fatalf("prep with scheduled meeting = %d %s", got.Code, got.Body.String())
	}
	prompt, _ = readOpenAIPrompt(t, noMeetingRequest)
	if !strings.Contains(prompt, "2030-01-15") {
		t.Errorf("prompt should name the scheduled meeting")
	}
	if !strings.Contains(prompt, "Upcoming 1:1 scheduled for 2030-01-15") {
		t.Errorf("prompt should mark the upcoming meeting in the evidence section")
	}
}
