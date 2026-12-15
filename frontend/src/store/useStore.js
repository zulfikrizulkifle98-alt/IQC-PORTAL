/**
 * useStore.js - THE APP'S MEMORY (zustand store)
 *
 * Holds all inspections and the catalog, plus the actions that change them
 * (add receiving, set up parts, update a line, finish, add/remove supplier/model/part, reset).
 * A copy is kept in the browser (key iqc-portal-v2) for a fast start. The real, shared copy is on the server:
 * api/sync.js watches this store, sends changes to the REST API and applies other people's changes.
 * The migrate() part upgrades old saved data.
 */
import * as zustand_1 from "zustand";
import * as middleware_1 from "zustand/middleware";
import * as checksheet_1 from "../lib/checksheet";
import * as utils_1 from "../lib/utils";
import * as catalog_1 from "../data/catalog";

const patchOne = (list, id, fn) => list.map((i) => (i.id === id ? fn(i) : i));
export const useStore = (0, zustand_1.create)()((0, middleware_1.persist)((set) => ({
    inspections: [],
    catalog: catalog_1.CATALOG,
    addInspection: (d) => {
        const item = {
            id: (0, utils_1.uid)(),
            ...d,
            status: 'pending',
            model: '',
            lines: [],
            inspectedAt: null,
        };
        set((s) => ({ inspections: [item, ...s.inspections] }));
        return item.id;
    },
    removeInspection: (id) => set((s) => ({ inspections: s.inspections.filter((i) => i.id !== id) })),
    setup: (id, d) => set((s) => ({ inspections: patchOne(s.inspections, id, (i) => ({ ...i, ...d })) })),
    resetSetup: (id) => set((s) => ({
        inspections: patchOne(s.inspections, id, (i) => ({
            ...i, lines: [], model: '', status: 'pending', inspectedAt: null,
        })),
    })),
    updateLine: (id, partNumber, patch) => set((s) => ({
        inspections: patchOne(s.inspections, id, (i) => ({
            ...i,
            lines: i.lines.map((l) => (l.partNumber === partNumber ? { ...l, ...patch } : l)),
        })),
    })),
    finish: (id) => set((s) => ({
        inspections: patchOne(s.inspections, id, (i) => ({
            ...i,
            status: 'complete',
            inspectedAt: i.inspectedAt || (0, utils_1.today)(),
            // lots inspected on a checksheet: OK = pass, NG = reject
            lines: i.lines.map((l) => l.category === 'similar' || !l.sheet
                ? l
                : { ...l, judgment: (0, checksheet_1.lineSheet)(l).overall === 'NG' ? 'reject' : 'pass' }),
        })),
    })),
    addSupplier: (supplier, region) => set((s) => ({ catalog: [...s.catalog, { supplier, region: region === 'overseas' ? 'overseas' : 'local', models: [] }] })),
    addModel: (supplier, model) => set((s) => ({
        catalog: s.catalog.map((x) => x.supplier === supplier ? { ...x, models: [...x.models, { model, parts: [] }] } : x),
    })),
    addPart: (supplier, model, part) => set((s) => ({
        catalog: s.catalog.map((x) => x.supplier === supplier
            ? { ...x, models: x.models.map((m) => (m.model === model ? { ...m, parts: [...m.parts, part] } : m)) }
            : x),
    })),
    updatePart: (supplier, model, partNumber, patch) => set((s) => ({
        catalog: s.catalog.map((x) => x.supplier === supplier
            ? { ...x, models: x.models.map((m) => (m.model === model ? { ...m, parts: m.parts.map((p) => (p.partNumber === partNumber ? { ...p, ...patch } : p)) } : m)) }
            : x),
    })),
    setSupplierRegion: (supplier, region) => set((s) => ({ catalog: s.catalog.map((x) => x.supplier === supplier ? { ...x, region } : x) })),
    removeSupplier: (supplier) => set((s) => ({ catalog: s.catalog.filter((x) => x.supplier !== supplier) })),
    removeModel: (supplier, model) => set((s) => ({
        catalog: s.catalog.map((x) => x.supplier === supplier ? { ...x, models: x.models.filter((m) => m.model !== model) } : x),
    })),
    removePart: (supplier, model, partNumber) => set((s) => ({
        catalog: s.catalog.map((x) => x.supplier === supplier
            ? { ...x, models: x.models.map((m) => (m.model === model ? { ...m, parts: m.parts.filter((p) => p.partNumber !== partNumber) } : m)) }
            : x),
    })),
    reset: () => set({ inspections: [], catalog: [] }),
}), {
    name: 'iqc-portal-v2',
    version: 7,
    // keep saved data; convert old Passed/Failed status to Complete and add the new AQL fields
    migrate: (persisted) => {
        const p = persisted;
        return {
            ...p,
            inspections: (p.inspections ?? []).map((i) => ({
                ...i,
                status: i.status === 'pending' ? 'pending' : 'complete',
                lines: (i.lines ?? []).map((l) => ({
                    ...l,
                    lotNumber: l.lotNumber ?? '',
                    aqlQty: l.aqlQty ?? l.qty,
                    aqlUom: l.aqlUom ?? 'PCS',
                    perAql: l.perAql ?? 0,
                    convUom: l.convUom ?? '',
                })),
            })),
        };
    },
}));
