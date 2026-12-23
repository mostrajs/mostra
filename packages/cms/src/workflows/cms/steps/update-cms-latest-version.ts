import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type {
  CmsLatestVersionMove,
  default as CmsModuleService,
} from "../../../modules/cms/service"

export type UpdateCmsLatestVersionInput = {
  /** The collection's slug. */
  collection: string
  document_id: string
  /** The stream whose latest version moves: `null` for the base values and the layout of blocks, or a language's code. */
  locale: string | null
  /** The version to make latest. */
  version_id: string
}

/**
 * Makes another version of a document's stream its latest, as a discard does.
 *
 * It reads the stream's version that is latest now, for the compensation, then takes the flag from it before it
 * gives the flag to the new one: two calls, as the unique index allows one latest version at a time and
 * one call's updates come in no set order. Moving the flag to the version that has it changes nothing.
 * The compensation moves it back the same way.
 */
export const updateCmsLatestVersionStep = createStep(
  "update-cms-latest-version",
  async (input: UpdateCmsLatestVersionInput, { container }) => {
    const service = container.resolve<CmsModuleService>(CMS_MODULE)
    const currentId = await service.findLatestVersionId(input)

    if (currentId === input.version_id) {
      return new StepResponse<void, CmsLatestVersionMove | null>(
        undefined,
        null
      )
    }

    const move = { from: currentId, to: input.version_id }

    await service.updateLatestVersion(move)

    return new StepResponse<void, CmsLatestVersionMove | null>(undefined, move)
  },
  async (move: CmsLatestVersionMove | null | undefined, { container }) => {
    if (!move) {
      return
    }

    const service = container.resolve<CmsModuleService>(CMS_MODULE)

    await service.updateLatestVersion({ from: move.to, to: move.from })
  }
)
