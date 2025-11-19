{{- define "aurora-mesh.fullname" -}}
{{- printf "%s-mesh" .Values.project.slug -}}
{{- end -}}

{{- define "aurora-mesh.serviceAccountName" -}}
{{- if .Values.serviceAccount.name -}}
{{ .Values.serviceAccount.name }}
{{- else -}}
{{ include "aurora-mesh.fullname" . }}-sa
{{- end -}}
{{- end -}}