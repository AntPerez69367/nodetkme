import { useState, useCallback } from "react";
import { useEditorStore } from "./EditorStore";
import type { RenderAssets } from "@/core/ImageRenderer";
import {
  createEPFData,
  countEPFFrames,
  loadEPF,
  type EPFData,
} from "@/formats/EPFFile";
import { parsePalettes, type Palette } from "@/formats/Palette256";
import { parsePaletteTable, type PaletteTable } from "@/formats/PaletteTable";
import { parseObjectInfos, type ObjectInfoEntry } from "@/formats/ObjectInfo";
import { parseArchive, extractArchiveFile } from "@/formats/ArchiveInfo";

export type AssetLoadingStatus =
  | { state: "idle" }
  | { state: "loading"; message: string }
  | { state: "loaded" }
  | { state: "error"; error: string };

export function useAssets() {
  const setAssets = useEditorStore((s) => s.setAssets);
  const [status, setStatus] = useState<AssetLoadingStatus>({ state: "idle" });
  const [tilesets, setTilesets] = useState<any>(null);
  const [objectInfo, setObjectInfo] = useState<ObjectInfoEntry[] | null>(null);

  const loadFromFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      setStatus({ state: "loading", message: "Reading files..." });

      try {
        const fileMap = new Map<string, File>();
        for (const f of files) {
          fileMap.set(f.name.toLowerCase(), f);
        }

        setStatus({ state: "loading", message: "Loading palettes..." });
        const tilePal = await loadPalette(fileMap, "tile.pal");
        const tileCPal = await loadPalette(fileMap, "tilec.pal");
        if (!tilePal || !tileCPal) {
          setStatus({ state: "error", error: "Missing tile.pal or tileC.pal" });
          return;
        }

        setStatus({ state: "loading", message: "Loading palette tables..." });
        const tileTBL = await loadPaletteTable(fileMap, "tile.tbl");
        const tileCTBL = await loadPaletteTable(fileMap, "tilec.tbl");
        if (!tileTBL || !tileCTBL) {
          setStatus({ state: "error", error: "Missing tile.tbl or tileC.tbl" });
          return;
        }

        setStatus({ state: "loading", message: "Loading object info..." });
        const objectInfos = await loadObjectInfos(fileMap, "sobj.tbl");
        if (!objectInfos) {
          setStatus({ state: "error", error: "Missing SObj.tbl" });
          return;
        }

        setStatus({ state: "loading", message: "Loading tiles..." });
        const tileEpf = await loadEPFs(fileMap, "tile");

        setStatus({ state: "loading", message: "Loading objects..." });
        const objectEpf = await loadEPFs(fileMap, "tilec");

        if (!tileEpf || !objectEpf) {
          setStatus({ state: "error", error: "Failed to load tile EPF data" });
          return;
        }

        const assets: RenderAssets = {
          tileEpf,
          objectEpf,
          tilePal,
          tileCPal,
          tileTBL,
          tileCTBL,
          objectInfos,
        };

        setAssets(assets);
        setTilesets(tileEpf);
        setObjectInfo(objectInfos);
        setStatus({ state: "loaded" });
      } catch (e) {
        setStatus({
          state: "error",
          error: e instanceof Error ? e.message : "Unknown error",
        });
      }
    },
    [setAssets],
  );

  return { status, loadFromFiles, tilesets, objectInfo };
}

async function loadPalette(
  files: Map<string, File>,
  name: string,
): Promise<Palette[] | null> {
  const file = files.get(name.toLowerCase());
  if (!file) return null;
  const buffer = await file.arrayBuffer();
  return parsePalettes(buffer);
}

async function loadPaletteTable(
  files: Map<string, File>,
  name: string,
): Promise<PaletteTable | null> {
  const file = files.get(name.toLowerCase());
  if (!file) return null;
  const buffer = await file.arrayBuffer();
  return parsePaletteTable(buffer);
}

async function loadObjectInfos(
  files: Map<string, File>,
  name: string,
): Promise<ObjectInfoEntry[] | null> {
  const file = files.get(name.toLowerCase());
  if (!file) return null;
  const buffer = await file.arrayBuffer();
  return parseObjectInfos(buffer);
}

async function loadEPFs(
  files: Map<string, File>,
  prefix: string,
): Promise<EPFData | null> {
  const epfBuffers: ArrayBuffer[] = [];

  for (let i = 0; i < 30; i++) {
    const epfName = `${prefix}${i}.epf`;
    const epfFile = files.get(epfName.toLowerCase());
    if (epfFile) {
      epfBuffers.push(await epfFile.arrayBuffer());
      continue;
    }

    const datName = `${prefix}${i}.dat`;
    const datFile = files.get(datName.toLowerCase());
    if (datFile) {
      const datBuffer = await datFile.arrayBuffer();
      const entries = parseArchive(datBuffer);
      for (const entry of entries) {
        if (entry.name.toLowerCase().endsWith(".epf")) {
          epfBuffers.push(extractArchiveFile(datBuffer, entry));
        }
      }
    }
  }

  if (epfBuffers.length === 0) return null;

  let totalFrames = 0;
  for (const buf of epfBuffers) {
    totalFrames += countEPFFrames(buf);
  }

  const epf = createEPFData(totalFrames);
  let offset = 0;
  for (const buf of epfBuffers) {
    offset = loadEPF(epf, buf, offset);
  }

  return epf;
}
