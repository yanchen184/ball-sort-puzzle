if (process.env.REACT_APP_TARGET === 'crazygames') {
  require('./crazygames/main');
} else {
  require('./webMain');
}
