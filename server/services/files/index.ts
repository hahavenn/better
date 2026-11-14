import __cancel from "./__cancel.js";
import __cleanup from "./__cleanup.js";
import __create from "./__create.js";
import __finish from "./__finish.js";
import __get from "./__get.js";
import __getFile from "./__getFile.js";
import __list from "./__list.js";
import __setFingerprint from "./__setFingerprint.js";
import __touch from "./__touch.js";

const FilesService = {
  cancel: __cancel,
  cleanup: __cleanup,
  create: __create,
  finish: __finish,
  get: __get,
  getFile: __getFile,
  list: __list,
  setFingerprint: __setFingerprint,
  touch: __touch,
};
export default FilesService;
