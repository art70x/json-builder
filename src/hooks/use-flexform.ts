import { useEffect, useReducer, type Dispatch } from 'react'
import { toast } from 'sonner'

import {
  createInitialModel,
  flexFormReducer,
  isSchemaLocked,
  type FlexAction,
} from '@/lib/flexform-state'
import { SAMPLE_STATE, type FlexFormState } from '@/types/flexform'

/**
 * Owns the dataset. `dispatch` is stable, and actions the schema rules refuse come back as a
 * notice that is shown once as a toast.
 */
export function useFlexForm(initial: FlexFormState = SAMPLE_STATE): {
  state: FlexFormState
  locked: boolean
  dispatch: Dispatch<FlexAction>
} {
  const [model, dispatch] = useReducer(flexFormReducer, initial, createInitialModel)

  useEffect(() => {
    if (model.notice) toast.warning(model.notice.message)
  }, [model.notice])

  return { state: model.objects, locked: isSchemaLocked(model.objects), dispatch }
}
