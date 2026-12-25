#!/usr/bin/env bash
set -eu
# Only for a separately authorised staging project. Scheduled storage incurs costs.
: "${STAGING_PROJECT:?Set an explicit staging project ID}"
test "${APPROVED_BACKUP_PROJECT:-}" = "$STAGING_PROJECT"
gcloud firestore backups schedules list --project="$STAGING_PROJECT" --database='(default)'
if test "${CREATE_SCHEDULE:-}" = "yes"; then
 gcloud firestore backups schedules create --project="$STAGING_PROJECT" --database='(default)' --recurrence=daily --retention=7d
fi
