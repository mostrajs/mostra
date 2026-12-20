import { MostraService } from "../../../src/lib/service/mostra-service"
import {
  TestCallout,
  TestFaq,
  TestRecipe,
  TestSection,
  TestSettings,
  TestSettingsLink,
  TestStep,
  TestTag,
  TestTip,
} from "./models"

/**
 * The content module of the plugin's own tests: it plays the project's module that holds the content
 * models, so the plugin's workflows and routes run against real tables. It extends `MostraService`, as a
 * host's module service does.
 */
export default class TestContentModuleService extends MostraService({
  TestRecipe,
  TestSection,
  TestStep,
  TestTip,
  TestCallout,
  TestTag,
  TestSettings,
  TestSettingsLink,
  TestFaq,
}) {}
