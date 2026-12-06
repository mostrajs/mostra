/**
 * The service of a project's own module under the key `cms`, which holds nothing of the plugin.
 */
export default class TestCmsModuleService {
  /**
   * Tells this service from the plugin's.
   *
   * @returns The owner of the module.
   */
  async getOwner(): Promise<string> {
    return "project"
  }
}
