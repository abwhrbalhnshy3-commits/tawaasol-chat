const router = require('express').Router();

router.use(require('./me'));
router.use(require('./settings'));
router.use(require('./contacts'));
router.use(require('./conversations'));
router.use(require('./requests'));
router.use(require('./media'));
router.use(require('./search'));

module.exports = router;
