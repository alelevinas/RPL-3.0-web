"use client";

import React, { useState } from "react";
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField, ToggleButton, ToggleButtonGroup,
} from "@mui/material";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CustomSnackbar from "@/components/CustomSnackbar";
import * as feedbackService from "@/services/feedbackService";
import type { FeedbackCategory } from "@/services/feedbackService";
import { useThemeMode } from "@/theme/ThemeProvider";
import { lightTokens, darkTokens } from "@/theme/tokens";

const MAX_LENGTH = 5000; // same limit as the API

const CATEGORIES: { value: FeedbackCategory; label: string; placeholder: string }[] = [
  { value: "problem", label: "Problema", placeholder: "¿Qué estabas haciendo y qué pasó?" },
  { value: "question", label: "Consulta", placeholder: "¿Qué querés saber sobre la plataforma?" },
  { value: "suggestion", label: "Sugerencia", placeholder: "¿Qué te gustaría que cambie?" },
];

/** Lets a logged-in user report a problem, ask something or suggest a change from any page. */
export default function FeedbackButton() {
  const { isDark } = useThemeMode();
  const t = isDark ? darkTokens : lightTokens;
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>("problem");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ text: string; severity: "success" | "error" } | null>(null);

  const send = async () => {
    setSending(true);
    try {
      // Only the path: a query string can carry tokens.
      await feedbackService.send({ category, message: message.trim(), page: window.location.pathname.slice(0, 255) });
      setOpen(false);
      setMessage("");
      setResult({ text: "¡Gracias! Recibimos tu mensaje.", severity: "success" });
    } catch (e) {
      // The dialog stays open with the text, so it can be sent again.
      const tooMany = (e as { status?: number })?.status === 429;
      setResult({
        text: tooMany ? "Enviaste muchos mensajes. Probá de nuevo más tarde." : "No pudimos enviar tu mensaje. Probá de nuevo.",
        severity: "error",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        size="small"
        aria-label="Enviar comentarios"
        sx={{
          color: t.textMuted, textTransform: "none", fontSize: "13px", fontWeight: 500, gap: "6px",
          minWidth: 0, px: "8px", borderRadius: "7px", "&:hover": { background: t.surface2 },
        }}
      >
        <ChatBubbleOutlineIcon sx={{ fontSize: 18 }} />
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Comentarios</Box>
      </Button>

      {/* Closing keeps the draft. */}
      <Dialog open={open} onClose={() => !sending && setOpen(false)} aria-labelledby="feedback-title" maxWidth="sm" fullWidth>
        <DialogTitle id="feedback-title">Envianos tus comentarios</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: "14px", mb: 2 }}>
            Sobre la plataforma: algo que no anda, una duda o una idea. Por dudas de un ejercicio, escribile a tu docente.
          </DialogContentText>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={category}
            onChange={(_, value: FeedbackCategory | null) => value && setCategory(value)}
            aria-label="Tipo de comentario"
            sx={{ mb: 2 }}
          >
            {CATEGORIES.map((c) => (
              <ToggleButton key={c.value} value={c.value} sx={{ textTransform: "none", px: { xs: 1, sm: 2 } }}>{c.label}</ToggleButton>
            ))}
          </ToggleButtonGroup>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={5}
            maxRows={12}
            label="Mensaje"
            placeholder={CATEGORIES.find((c) => c.value === category)?.placeholder}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            slotProps={{ htmlInput: { maxLength: MAX_LENGTH }, inputLabel: { shrink: true } }}
            helperText="Se envía con tu usuario, tu navegador y la página en la que estás. No incluyas contraseñas."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} disabled={sending}>Cancelar</Button>
          <Button onClick={send} disabled={sending || !message.trim()} variant="contained">{sending ? "Enviando…" : "Enviar"}</Button>
        </DialogActions>
      </Dialog>

      <CustomSnackbar open={!!result} message={result?.text} severity={result?.severity} onClose={() => setResult(null)} />
    </>
  );
}
