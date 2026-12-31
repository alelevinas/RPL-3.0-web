"use client";

import React, { useState } from "react";
import { Box, Tabs, Tab, IconButton, TextField, Button, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import MonacoEditor from "./MonacoEditor";
import { getMonacoLanguage, getFileExtension } from "@/utils/constants";
import type { FileDisplayMode } from "@/types";

type Props = {
  files: Record<string, string>;
  language: string;
  readOnly?: boolean;
  onChange?: (files: Record<string, string>) => void;
  filesMetadata?: Record<string, { display: FileDisplayMode }>;
  height?: string;
};

export default function MultipleTabsEditor({ files, language, readOnly = false, onChange, filesMetadata, height = "500px" }: Props) {
  const fileNames = Object.keys(files);
  const [activeTab, setActiveTab] = useState(0);
  const [newFileName, setNewFileName] = useState("");
  const [showNewFile, setShowNewFile] = useState(false);
  const [nameTaken, setNameTaken] = useState(false);
  const fill = height === "100%";

  const safeTab = Math.min(activeTab, Math.max(0, fileNames.length - 1));
  const currentFile = fileNames[safeTab] || "";
  const currentContent = files[currentFile] || "";
  const monacoLang = getMonacoLanguage(language);

  const isFileReadOnly = (name: string) => {
    if (readOnly) return true;
    const meta = filesMetadata?.[name];
    if (!meta) return false;
    return meta.display === "read" || meta.display === "hidden";
  };

  const canDelete = (name: string) => {
    if (readOnly) return false;
    const meta = filesMetadata?.[name];
    if (!meta) return true;
    return meta.display === "read_write";
  };

  const handleContentChange = (value: string | undefined) => {
    // Loading other content in a read-only file also counts as a change for the editor.
    if (!onChange || !currentFile || isFileReadOnly(currentFile)) return;
    onChange({ ...files, [currentFile]: value || "" });
  };

  const handleAddFile = () => {
    if (!newFileName.trim() || !onChange) return;
    const ext = getFileExtension(language);
    const typed = newFileName.trim();
    const name = typed.includes(".") ? typed : `${typed}${ext}`;
    // Adding it again would empty the one that is there.
    if (name in files) { setNameTaken(true); return; }
    onChange({ ...files, [name]: "" });
    setNewFileName("");
    setShowNewFile(false);
    setActiveTab(fileNames.length);
  };

  const handleDeleteFile = (name: string) => {
    if (!onChange) return;
    const next = { ...files };
    delete next[name];
    onChange(next);
    setActiveTab(0);
  };

  return (
    <Box sx={fill ? { height: "100%", minHeight: 0, display: "flex", flexDirection: "column" } : undefined}>
      <Box sx={{ display: "flex", alignItems: "center", borderBottom: 1, borderColor: "divider", bgcolor: "background.paper", flexShrink: 0 }}>
        <Tabs value={safeTab} onChange={(_, v) => setActiveTab(v)} variant="scrollable" scrollButtons="auto">
          {fileNames.map((name) => (
            <Tab
              key={name}
              label={
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  {name}
                  {canDelete(name) && (
                    <CloseIcon
                      fontSize="small"
                      onClick={(e) => { e.stopPropagation(); handleDeleteFile(name); }}
                      sx={{ ml: 0.5, fontSize: 16, "&:hover": { color: "error.main" } }}
                    />
                  )}
                </Box>
              }
            />
          ))}
        </Tabs>
        {!readOnly && (
          <IconButton size="small" aria-label="Agregar archivo" title="Agregar archivo" onClick={() => setShowNewFile(true)} sx={{ ml: 1, color: "text.primary" }}>
            <AddIcon />
          </IconButton>
        )}
      </Box>

      {showNewFile && (
        <Stack direction="row" spacing={1} sx={{ p: 1, bgcolor: "background.paper", flexShrink: 0 }}>
          <TextField size="small" autoFocus placeholder="Nombre del archivo" value={newFileName} error={nameTaken} helperText={nameTaken ? "Ya hay un archivo con ese nombre" : undefined} onChange={(e) => { setNewFileName(e.target.value); setNameTaken(false); }} onKeyDown={(e) => e.key === "Enter" && handleAddFile()} />
          <Button size="small" onClick={handleAddFile}>Agregar</Button>
          <Button size="small" color="inherit" onClick={() => setShowNewFile(false)}>Cancelar</Button>
        </Stack>
      )}

      {currentFile && (
        <Box sx={fill ? { flex: 1, minHeight: 0 } : undefined}>
          {/* One editor per file. Sharing it, changing tabs wrote one file's content in another, and undo did too. */}
          <MonacoEditor
            key={currentFile}
            value={currentContent}
            language={monacoLang}
            readOnly={isFileReadOnly(currentFile)}
            onChange={handleContentChange}
            height={height}
          />
        </Box>
      )}
    </Box>
  );
}
