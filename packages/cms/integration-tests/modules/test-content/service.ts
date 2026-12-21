import { MostraService } from "../../../src/lib/service/mostra-service"
import {
  TestAccordionItem,
  TestArea,
  TestCard,
  TestCardGrid,
  TestFooter,
  TestHero,
  TestImageText,
  TestMenuLink,
  TestPage,
  TestPost,
  TestPostAuthor,
  TestPostTag,
  TestProductPage,
  TestProductSettings,
  TestSiteSettings,
  TestText,
} from "./models"

/**
 * The content module of the plugin's own tests: it plays the project's module that holds the content
 * models, so the plugin's workflows and routes run against real tables. It extends `MostraService`, as a
 * host's module service does.
 */
export default class TestContentModuleService extends MostraService({
  TestPost,
  TestArea,
  TestCardGrid,
  TestCard,
  TestImageText,
  TestHero,
  TestText,
  TestAccordionItem,
  TestPostTag,
  TestPostAuthor,
  TestSiteSettings,
  TestMenuLink,
  TestFooter,
  TestPage,
  TestProductPage,
  TestProductSettings,
}) {}
