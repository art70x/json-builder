import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { openDB, type IDBPDatabase } from 'idb'

export interface Dataset {
  id: number
  created: number
  json: string
  name: string
}

// Kept as the original name on purpose: renaming the app must not orphan datasets people already saved.
const DB_NAME = 'json-data-builder'
const STORE_NAME = 'datasets'
const DB_VERSION = 1

let databasePromise: Promise<IDBPDatabase> | null = null

/** One shared connection instead of a new, never-closed one per call. */
function getDatabase(): Promise<IDBPDatabase> {
  databasePromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        })
        store.createIndex('name', 'name', { unique: false })
      }
    },
    terminated() {
      databasePromise = null
    },
  }).catch((error: unknown) => {
    databasePromise = null
    throw error
  })
  return databasePromise
}

async function getAllDatasets(): Promise<Dataset[]> {
  const database = await getDatabase()
  const datasets: Dataset[] = await database.getAll(STORE_NAME)
  return datasets.toSorted((a, b) => b.created - a.created)
}

async function saveDataset(name: string, json: string): Promise<number> {
  const database = await getDatabase()
  const id = await database.add(STORE_NAME, { name, json, created: Date.now() })
  return Number(id)
}

async function deleteDataset(id: number): Promise<void> {
  const database = await getDatabase()
  await database.delete(STORE_NAME, id)
}

export function useGetAllDatasets() {
  return useQuery<Dataset[]>({
    queryKey: ['datasets'],
    queryFn: getAllDatasets,
    // IndexedDB failures (private mode, blocked storage) are not transient: show the error at once.
    retry: false,
  })
}

export function useSaveDataset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name, json }: { name: string; json: string }) => saveDataset(name, json),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['datasets'] }),
  })
}

export function useDeleteDataset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteDataset(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['datasets'] }),
  })
}
