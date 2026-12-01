const BASE_URL = "http://localhost:8080/api";

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  const text = await response.text();
  if (!text) {
    return null;
  }
  return JSON.parse(text);
}

export function getEngineers(filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.archived) {
    parameters.set("archived", filters.archived);
  }
  const query = parameters.toString();
  return request(`/engineers${query ? `?${query}` : ""}`);
}

export function createEngineer(engineer) {
  return request("/engineers", {
    method: "POST",
    body: JSON.stringify(engineer),
  });
}

export function updateEngineer(engineerId, engineer) {
  return request(`/engineers/${engineerId}`, {
    method: "PUT",
    body: JSON.stringify(engineer),
  });
}

export function archiveEngineer(engineerId, departure) {
  return request(`/engineers/${engineerId}/archive`, {
    method: "POST",
    body: JSON.stringify(departure),
  });
}

export function restoreEngineer(engineerId) {
  return request(`/engineers/${engineerId}/restore`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function getNotes(engineerId = "") {
  const query = engineerId ? `?engineerId=${engineerId}` : "";
  return request(`/notes${query}`);
}

export function createNote(note) {
  return request("/notes", {
    method: "POST",
    body: JSON.stringify(note),
  });
}

export function updateNote(id, note) {
  return request(`/notes/${id}`, {
    method: "PUT",
    body: JSON.stringify(note),
  });
}

export function deleteNote(id) {
  return request(`/notes/${id}`, { method: "DELETE" });
}

export function getSettings() {
  return request("/settings");
}

export function updateSetting(key, value) {
  return request(`/settings/${key}`, {
    method: "PUT",
    body: JSON.stringify({ key, value }),
  });
}

export function getIntegrations() {
  return request("/integrations");
}

export function saveIntegration(provider, integration) {
  return request(`/integrations/${provider}`, {
    method: "PUT",
    body: JSON.stringify({ ...integration, provider }),
  });
}

export function deleteIntegration(provider) {
  return request(`/integrations/${provider}`, { method: "DELETE" });
}

export function testIntegration(provider) {
  return request(`/integrations/${provider}/test`, { method: "POST" });
}

export function getAIProviders() {
  return request("/ai-providers");
}

export function saveAIProvider(provider, configuration) {
  return request(`/ai-providers/${provider}`, {
    method: "PUT",
    body: JSON.stringify(configuration),
  });
}

export function deleteAIProvider(provider) {
  return request(`/ai-providers/${provider}`, { method: "DELETE" });
}

export function getAIAnalyses(engineerId, kind) {
  const suffix = kind ? `?kind=${encodeURIComponent(kind)}` : "";
  return request(`/engineers/${engineerId}/ai-analyses${suffix}`);
}

export function createAIAnalysis(engineerId, input) {
  return request(`/engineers/${engineerId}/ai-analyses`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function deleteAIAnalysis(id) {
  return request(`/ai-analyses/${id}`, { method: "DELETE" });
}

export function getNoteAttachments(noteId) {
  return request(`/notes/${noteId}/attachments`);
}

export async function uploadNoteAttachment(noteId, formData) {
  const response = await fetch(
    `http://localhost:8080/api/notes/${noteId}/attachments`,
    { method: "POST", credentials: "include", body: formData },
  );
  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function deleteAttachment(attachmentId) {
  return request(`/attachments/${attachmentId}`, { method: "DELETE" });
}

export async function createNoteWithAttachment(formData) {
  const response = await fetch(
    "http://localhost:8080/api/notes-with-attachment",
    { method: "POST", credentials: "include", body: formData },
  );
  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function getGoals(engineerId, filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.status) {
    parameters.set("status", filters.status);
  }
  if (filters.reviewCycle) {
    parameters.set("reviewCycle", filters.reviewCycle);
  }
  const query = parameters.toString();
  return request(
    `/engineers/${engineerId}/goals${query ? `?${query}` : ""}`,
  );
}

export function createGoal(engineerId, goal) {
  return request(`/engineers/${engineerId}/goals`, {
    method: "POST",
    body: JSON.stringify(goal),
  });
}

export function updateGoal(goalId, goal) {
  return request(`/goals/${goalId}`, {
    method: "PUT",
    body: JSON.stringify(goal),
  });
}

export function deleteGoal(goalId) {
  return request(`/goals/${goalId}`, { method: "DELETE" });
}

export function getOneOnOnes(engineerId, status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/engineers/${engineerId}/one-on-ones${query}`);
}

export function createOneOnOne(engineerId, meeting) {
  return request(`/engineers/${engineerId}/one-on-ones`, {
    method: "POST",
    body: JSON.stringify(meeting),
  });
}

export function updateOneOnOne(meetingId, meeting) {
  return request(`/one-on-ones/${meetingId}`, {
    method: "PUT",
    body: JSON.stringify(meeting),
  });
}

export function deleteOneOnOne(meetingId) {
  return request(`/one-on-ones/${meetingId}`, { method: "DELETE" });
}

export function getOnboardingProfile(engineerId) {
  return request(`/engineers/${engineerId}/onboarding-profile`);
}

export function upsertOnboardingProfile(engineerId, profile) {
  return request(`/engineers/${engineerId}/onboarding-profile`, {
    method: "PUT",
    body: JSON.stringify(profile),
  });
}

export async function parseOnboardingFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(
    "http://localhost:8080/api/onboarding-profile/parse",
    { method: "POST", credentials: "include", body: formData },
  );
  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function getDevelopmentPlans(engineerId) {
  return request(`/engineers/${engineerId}/development-plans`);
}

export function createDevelopmentPlan(engineerId, plan) {
  return request(`/engineers/${engineerId}/development-plans`, {
    method: "POST",
    body: JSON.stringify(plan),
  });
}

export function updateDevelopmentPlan(planId, plan) {
  return request(`/development-plans/${planId}`, {
    method: "PUT",
    body: JSON.stringify(plan),
  });
}

export function deleteDevelopmentPlan(planId) {
  return request(`/development-plans/${planId}`, { method: "DELETE" });
}

export async function parseDevelopmentPlanFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(
    "http://localhost:8080/api/development-plans/parse",
    { method: "POST", credentials: "include", body: formData },
  );
  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function getFollowUps(engineerId, status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/engineers/${engineerId}/follow-ups${query}`);
}

export function createFollowUp(engineerId, followUp) {
  return request(`/engineers/${engineerId}/follow-ups`, {
    method: "POST",
    body: JSON.stringify(followUp),
  });
}

export function updateFollowUp(followUpId, followUp) {
  return request(`/follow-ups/${followUpId}`, {
    method: "PUT",
    body: JSON.stringify(followUp),
  });
}

export function deleteFollowUp(followUpId) {
  return request(`/follow-ups/${followUpId}`, { method: "DELETE" });
}

export function getRecognitions(engineerId, filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.category) {
    parameters.set("category", filters.category);
  }
  if (filters.reviewCycle) {
    parameters.set("reviewCycle", filters.reviewCycle);
  }
  const query = parameters.toString();
  return request(
    `/engineers/${engineerId}/recognitions${query ? `?${query}` : ""}`,
  );
}

export function createRecognition(engineerId, recognition) {
  return request(`/engineers/${engineerId}/recognitions`, {
    method: "POST",
    body: JSON.stringify(recognition),
  });
}

export function updateRecognition(recognitionId, recognition) {
  return request(`/recognitions/${recognitionId}`, {
    method: "PUT",
    body: JSON.stringify(recognition),
  });
}

export function deleteRecognition(recognitionId) {
  return request(`/recognitions/${recognitionId}`, { method: "DELETE" });
}

export function getRecognitionAttachments(recognitionId) {
  return request(`/recognitions/${recognitionId}/attachments`);
}

export async function uploadRecognitionAttachment(recognitionId, formData) {
  const response = await fetch(
    `http://localhost:8080/api/recognitions/${recognitionId}/attachments`,
    { method: "POST", credentials: "include", body: formData },
  );
  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export async function createRecognitionWithAttachment(engineerId, formData) {
  const response = await fetch(
    `http://localhost:8080/api/engineers/${engineerId}/recognitions-with-attachment`,
    { method: "POST", credentials: "include", body: formData },
  );
  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function getTimeline(engineerId, filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.eventType) {
    parameters.set("eventType", filters.eventType);
  }
  if (filters.reviewCycle) {
    parameters.set("reviewCycle", filters.reviewCycle);
  }
  if (filters.from) {
    parameters.set("from", filters.from);
  }
  if (filters.to) {
    parameters.set("to", filters.to);
  }
  const query = parameters.toString();
  return request(
    `/engineers/${engineerId}/timeline${query ? `?${query}` : ""}`,
  );
}

export function getJiraEvidence(engineerId, filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.from) {
    parameters.set("from", filters.from);
  }
  if (filters.to) {
    parameters.set("to", filters.to);
  }
  if (filters.page) {
    parameters.set("page", filters.page);
  }
  const query = parameters.toString();
  return request(
    `/engineers/${engineerId}/jira-evidence${query ? `?${query}` : ""}`,
  );
}

export function acceptJiraEvidence(engineerId, items) {
  return request(`/engineers/${engineerId}/jira-evidence/accept`, {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export function getGitEvidence(provider, engineerId, filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.from) {
    parameters.set("from", filters.from);
  }
  if (filters.to) {
    parameters.set("to", filters.to);
  }
  if (filters.page) {
    parameters.set("page", filters.page);
  }
  const query = parameters.toString();
  return request(
    `/engineers/${engineerId}/${provider}-evidence${query ? `?${query}` : ""}`,
  );
}

export function acceptGitEvidence(provider, engineerId, items) {
  return request(`/engineers/${engineerId}/${provider}-evidence/accept`, {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export function getDashboardAttention(filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.type) {
    parameters.set("type", filters.type);
  }
  if (filters.severity) {
    parameters.set("severity", filters.severity);
  }
  const query = parameters.toString();
  return request(`/dashboard/attention${query ? `?${query}` : ""}`);
}

export function getUpcomingOneOnOnes(days = 14) {
  return request(`/dashboard/upcoming-one-on-ones?days=${days}`);
}

export function getDashboardFollowUps(filters = {}) {
  const parameters = new URLSearchParams();
  parameters.set("overdue", String(filters.overdue ?? true));
  if (filters.status) {
    parameters.set("status", filters.status);
  }
  if (filters.priority) {
    parameters.set("priority", filters.priority);
  }
  if (filters.engineerId) {
    parameters.set("engineerId", filters.engineerId);
  }
  if (filters.owner) {
    parameters.set("owner", filters.owner);
  }
  return request(`/dashboard/follow-ups?${parameters.toString()}`);
}

export function getDashboardGoals(filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.includeClosed) {
    parameters.set("includeClosed", "true");
  }
  if (filters.health) {
    parameters.set("health", filters.health);
  }
  if (filters.status) {
    parameters.set("status", filters.status);
  }
  if (filters.priority) {
    parameters.set("priority", filters.priority);
  }
  if (filters.engineerId) {
    parameters.set("engineerId", filters.engineerId);
  }
  if (filters.reviewCycle) {
    parameters.set("reviewCycle", filters.reviewCycle);
  }
  const query = parameters.toString();
  return request(`/dashboard/goals${query ? `?${query}` : ""}`);
}

export function getEvidenceRecency(filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.recency) {
    parameters.set("recency", filters.recency);
  }
  if (filters.engineerId) {
    parameters.set("engineerId", filters.engineerId);
  }
  if (filters.team) {
    parameters.set("team", filters.team);
  }
  if (filters.reviewCycle) {
    parameters.set("reviewCycle", filters.reviewCycle);
  }
  const query = parameters.toString();
  return request(`/dashboard/evidence-recency${query ? `?${query}` : ""}`);
}

export function getReviewPeriods() {
  return request("/review-periods");
}

export function createReviewPeriod(period) {
  return request("/review-periods", {
    method: "POST",
    body: JSON.stringify(period),
  });
}

export function updateReviewPeriod(periodId, period) {
  return request(`/review-periods/${periodId}`, {
    method: "PUT",
    body: JSON.stringify(period),
  });
}

export function deleteReviewPeriod(periodId) {
  return request(`/review-periods/${periodId}`, { method: "DELETE" });
}

export function getReviewReadiness(filters = {}) {
  const parameters = new URLSearchParams();
  if (filters.readiness) {
    parameters.set("readiness", filters.readiness);
  }
  if (filters.engineerId) {
    parameters.set("engineerId", filters.engineerId);
  }
  if (filters.team) {
    parameters.set("team", filters.team);
  }
  if (filters.reviewCycle) {
    parameters.set("reviewCycle", filters.reviewCycle);
  }
  if (filters.endingWithinDays) {
    parameters.set("endingWithinDays", filters.endingWithinDays);
  }
  const query = parameters.toString();
  return request(`/dashboard/review-readiness${query ? `?${query}` : ""}`);
}

// --- Authentication ---------------------------------------------------------

export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}

export function getMe() {
  return request("/auth/me");
}

export function getRegistrationStatus() {
  return request("/auth/registration-status");
}

export function registerAccount(registration) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify(registration),
  });
}

// --- Engineer portal access (manager) ---------------------------------------

export function getPortalAccess(engineerId) {
  return request(`/engineers/${engineerId}/portal-access`);
}

export function createPortalAccess(engineerId, access) {
  return request(`/engineers/${engineerId}/portal-access`, {
    method: "POST",
    body: JSON.stringify(access),
  });
}

export function resetPortalAccess(engineerId, access) {
  return request(`/engineers/${engineerId}/portal-access`, {
    method: "PUT",
    body: JSON.stringify(access),
  });
}

export function revokePortalAccess(engineerId) {
  return request(`/engineers/${engineerId}/portal-access`, { method: "DELETE" });
}
