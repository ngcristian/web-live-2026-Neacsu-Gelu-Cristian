export function validateEnrollment(input) {
  const rawName = typeof input?.name === "string" ? input.name : "";
  const rawEmail = typeof input?.email === "string" ? input.email : "";
  const track = typeof input?.track === "string" ? input.track : "";
  const terms = input?.terms === true;

  const values = {
    name: rawName.trim(),
    email: rawEmail.trim(),
    track,
    terms,
  };

  const errors = {};

  if (!values.name) {
    errors.name = "Enter your name";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Enter a valid email address";
  }

  if (values.track !== "frontend" && values.track !== "backend") {
    errors.track = "Choose a learning track";
  }

  if (!values.terms) {
    errors.terms = "Accept the lab rules";
  }

  return { values, errors };
}

export function handleSubmission(input, ui) {
  const { values, errors } = validateEnrollment(input);
  const hasErrors = Object.keys(errors).length > 0;
  // TODO: coordinate error display/focus or one valid submission.
if (hasErrors) {
    ui.setErrors?.(errors);
    ui.focusSummary?.();
    return { ok: false, errors };
  }
  ui.setErrors?.({});
  ui.submit?.(values);
  return { ok: true, values };
}