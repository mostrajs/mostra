import { Module } from "@medusajs/framework/utils"
import TestCmsModuleService from "./service"

export const TEST_CMS_MODULE = "cms"

export default Module(TEST_CMS_MODULE, {
  service: TestCmsModuleService,
})
