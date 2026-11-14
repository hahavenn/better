import __cancel from "./__cancel.js";
import __collect from "./__collect.js";
import __create from "./__create.js";
import __fingerprint from "./__fingerprint.js";
import __finish from "./__finish.js";
import __getFile from "./__getFile.js";
import __known from "./__known.js";
import __list from "./__list.js";
import __touch from "./__touch.js";

const FilesRepository = {
  cancel: __cancel,
  collect: __collect,
  create: __create,
  fingerprint: __fingerprint,
  finish: __finish,
  getFile: __getFile,
  known: __known,
  list: __list,
  touch: __touch,
};
export default FilesRepository;
