// const { Resolver } = require("@stoplight/json-ref-resolver");
const Validator = require('jsonschema').Validator;
const wlogger = require('wizzit-logger');
let swagger_spec = require('./swagger_v2.json');

const controller_property = 'x-swagger-router-controller';
const cur_dir = __dirname;
const controller_path = `${cur_dir}/../controllers/`;
const parameter_sources = {
  PATH: 'path',
  QUERY: 'query',
  HEADER: 'header',
  BODY: 'body',
};

const OBJECT_TYPE = 'object';
const REF_PROPERTY_NAME = '$ref';
const LOCAL_PATH_PREFIX = '#/';
const PATH_DELIMITER = '/';

const validator = new Validator();

let parameterized_paths = [];

async function swagger_2_express_initialize() {
  prepare_parameterized_paths();
  try {
    resolve_local_refs(swagger_spec);
  } catch (ex) {
    wlogger.log_console(wlogger.levels.INFO, 'aken', `Error resolving local references in Swagger spec:  ${ex.mmessage} ${ex.stack}`, {});
  }
}

function property_value_at_absolute_local_path(root_object, path) {
  //
  // assume path starts with "#/" and
  // slice off the rest of the path after "#/"
  //
  path = path.slice(2);
  var path_parts = path.split(PATH_DELIMITER);
  var current_property = root_object;
  for (const path_part of path_parts) {
    current_property = current_property[path_part];
  }
  return current_property;
}

function resolve_local_refs_recursive(root_object, current_property, current_property_path) {
  if (typeof current_property == OBJECT_TYPE) {
    for (const property_name in current_property) {
      const property_value = current_property[property_name];
      if (property_name == REF_PROPERTY_NAME) {
        if (property_value.startsWith(LOCAL_PATH_PREFIX)) {
          // We disallow recursive refs, so
          // $refs cannot point to a path containing the current path
          // that the ref is in (first condition below)
          // $refs cannot point to other refs (second, nested condition  below)
          if (!current_property_path.startsWith(property_value)) {
            const ref_value = property_value_at_absolute_local_path(root_object, property_value);
            if (ref_value[REF_PROPERTY_NAME] == undefined) {
              const ref_value_copy = deep_clone(ref_value);
              Object.assign(current_property, ref_value_copy);
              delete current_property[REF_PROPERTY_NAME];
            }
          }
        }
      }
      const property_path = `${current_property_path}/${property_name}`;
      resolve_local_refs_recursive(root_object, property_value, property_path);
    }
  }
}

function resolve_local_refs(root_object) {
  resolve_local_refs_recursive(root_object, root_object, LOCAL_PATH_PREFIX);
}

function prepare_parameterized_paths() {
  if (swagger_spec.paths == undefined) {
    wlogger.log_console(wlogger.levels.INFO, 'aken', 'Error initializing swagger middleware. Swagger specification contains no paths', {});
  } else {
    for (const path in swagger_spec.paths) {
      const matches = path.match(/\{[A-Za-z0-9_-]{1,}\}/g);
      if (matches != undefined && matches.length > 0) {
        const prefix = path.substring(0, path.indexOf('{') - 1);
        let parameters = [];
        for (path_parameter of matches) {
          parameters.push(path_parameter.substring(1, path_parameter.length - 1));
        }
        parameterized_paths.push({
          prefix,
          path,
          parameters,
        });
      }
    }
  }
}

function load_module(path) {
  try {
    return require(path);
  } catch (error) {
    console.log('error ', error)
    wlogger.debug(`Error loading module ${path}: ${error}`);
    return undefined;
  }
}

function get_path_config_and_params(req) {
  let ret = {
    path_definition: {},
    parameterized_path: {},
  };
  const path = req.path;

  if (swagger_spec.paths == undefined || swagger_spec.paths[path] == undefined) {
    for (let parameterized_path of parameterized_paths) {
      if (path.startsWith(parameterized_path.prefix)) {
        Object.assign(ret, {
          path_definition: swagger_spec.paths[parameterized_path.path],
          parameterized_path: parameterized_path,
        });
        return ret;
      }
    }
    return undefined;
  } else {
    ret.path_definition = swagger_spec.paths[path];
    return ret;
  }
}

const OBJECT = 'object';

//
// Deep clones a provided value
//
// If the source has a primitive type or is a function
// simply returns the source value
//
// If the source is an array or object, creates a new
// array/object and copies across the members of the source
// calling deepClone(source) recursively on each member value
// to ensure that nested object/array values are all
// cloned, not passed by reference
//

function deep_clone(source) {
  if (typeof source != OBJECT)
    //
    // unidentified, biginit, boolean, number, string, symbol, function
    //
    return source;
  else {
    //
    // null, object, array
    //
    if (source === null) return source;
    if (Array.isArray(source)) {
      const dest = [];
      for (i = 0; i < source.length; i++) {
        dest.push(deep_clone(source[i]));
      }
      return dest;
    } else {
      const dest = {};
      for (propName in source) {
        dest[propName] = deep_clone(source[propName]);
      }
      return dest;
    }
  }
}

function get_schema(parameter_definition) {
  let schema = undefined;
  if (parameter_definition.in == undefined) {
    return undefined;
  } else {
    switch (parameter_definition.in) {
      case parameter_sources.PATH:
      case parameter_sources.QUERY:
      case parameter_sources.HEADER:
        const parameter_schema = deep_clone(parameter_definition);
        delete parameter_schema.in;
        delete parameter_schema.name;
        delete parameter_schema.required;
        delete parameter_schema.description;
        schema = parameter_schema;
        break;
      case parameter_sources.BODY: {
        schema = parameter_definition.schema;
        break;
      }
    }
  }
  if (schema != undefined && schema.type == undefined) {
    schema.type = 'object';
  }
  return schema;
}

async function swagger_2_express(req, res, next) {
  wlogger.debug('SWAGGER_2: EXECUTING MIDDLEWARE FOR PATH: ', req.path);
  const path_and_param_definition = get_path_config_and_params(req);
  if (path_and_param_definition == undefined) {
    next();
  } else {
    const path_definition = path_and_param_definition.path_definition;
    const parameterized_path = path_and_param_definition.parameterized_path;
    if (path_definition[controller_property] == undefined) {
      //x-swagger-router-controller not defined for path in swagger spec
      wlogger.debug('SWAGGER_2: CONTROLLER NOT DEFINED: ', controller_property);
      res.status(500).send('Internal Server Error: Controller not defined');
      return;
    } else {
      const controller_module = load_module(`${controller_path}${path_definition[controller_property]}`);
      if (controller_module == undefined) {
        //specified controller module file not found
        wlogger.debug(`SWAGGER_2: MODULE NOT FOUND: ${controller_path}${path_definition[controller_property]}`);
        res.status(500).send('Internal Server Error: Module not found');
        return;
      } else {
        const http_method_definition = path_definition[req.method] != undefined ? path_definition[req.method] : path_definition[req.method.toLowerCase()];
        if (http_method_definition == undefined) {
          //HTTP method definition not found for path in swagger spec (e.g. "get", "post")
          wlogger.debug(`SWAGGER_2: NO SWAGGER DEFINITION FOR METHOD ${req.method} AT ROUTE ${req.path}`);
          res.status(405).send('Route does not support ' + req.method + ' method');
          return;
        } else {
          const function_name = http_method_definition.operationId;
          if (function_name == undefined) {
            wlogger.debug(`SWAGGER_2: NO SWAGGER DEFINITION FOR CONTROLLER FUNCTION AT ROUTE ${req.path}`);
            res.status(500).send('Internal Server Error: Function not defined');
            return;
          } else {
            const endpoint_function = controller_module[function_name];
            if (endpoint_function == undefined) {
              wlogger.debug(`SWAGGER_2: ENDPOINT FUNCTION ${function_name} NOT FOUND IN CONTROLLER MODULE ${path_definition[controller_property]} AT ROUTE ${req.path}`);
              res.status(500).send('Internal Server Error: Function not found');
              return;
            } else {
              try {
                //We now have the endpoint function to execute
                //Before calling it, Gather request parameters and validate them
                //TODO
                if (parameterized_path != undefined && parameterized_path.parameters != undefined && parameterized_path.parameters.length > 0) {
                  const path = req.path;
                  const prefix_length = parameterized_path.prefix.length + 1;
                  const path_parameter_string = path.substring(prefix_length);
                  const path_parameter_values = path_parameter_string.split('/');
                  const param_assignment_steps = path_parameter_values.length >= parameterized_path.parameters.length ? parameterized_path.parameters.length : path_parameter_values.length;
                  for (i = 0; i < param_assignment_steps; i++) {
                    const param_name = parameterized_path.parameters[i];
                    const param_value = path_parameter_values[i];
                    req.params[param_name] = param_value;
                  }
                }
                wlogger.debug(`SWAGGER_2: req.params ${JSON.stringify(req.params)}`);
                const parameters = http_method_definition.parameters;
                if (parameters != undefined) {
                  for (const parameter_definition of parameters) {
                    const parameter_required = parameter_definition.required != undefined ? parameter_definition.required : false;
                    const parameter_name = parameter_definition.name;
                    const parameter_schema = get_schema(parameter_definition);
                    if (parameter_schema == undefined) {
                      wlogger.debug(`SWAGGER_2: BAD SWAGGER PARAMETER DEFINITION AT ROUTE ${req.path}`);
                      res.status(500).send('Internal Server Error: Bad parameter definition');
                    }
                    let param_to_test = undefined;
                    let required_parameter_present = true;
                    switch (parameter_definition.in) {
                      case parameter_sources.PATH:
                        if (parameter_required && req.params[parameter_name] == undefined) {
                          required_parameter_present = false;
                        }
                        param_to_test = req.params[parameter_name];
                        break;
                      case parameter_sources.QUERY:
                        if (parameter_required && req.query[parameter_name] == undefined) {
                          required_parameter_present = false;
                        }
                        param_to_test = req.query[parameter_name];
                        break;
                      case parameter_sources.HEADER:
                        if (parameter_required && req.headers[parameter_name] == undefined) {
                          required_parameter_present = false;
                        }
                        param_to_test = req.headers[parameter_name];
                        break;
                      case parameter_sources.BODY:
                        if (parameter_required && req.body == undefined) {
                          required_parameter_present = false;
                        }
                        param_to_test = req.body;
                        break;
                    }
                    wlogger.debug('SWAGGER_2: PATH - ', req.path, ', PARAMETERS - ', param_to_test, ', VALIDATION SCHEMA - ', parameter_schema);
                    if (!required_parameter_present) {
                      wlogger.debug(`SWAGGER_2: MISSING REQUIRED PARAMETER ${parameter_name} AT ROUTE ${req.path}`);
                      res.status(400).send('Bad request: Required parameter missing');
                      return;
                    }
                    const validation = validator.validate(param_to_test, parameter_schema);
                    if (!validation.valid) {
                      wlogger.debug(`SWAGGER_2: PARAMETERS FAILED SCHEMA CHECK AT ROUTE ${req.path}`, param_to_test);
                      res.status(400).send('Bad request: Invalid request schema');
                      return;
                    }
                  }
                }
              } catch (parameter_error) {
                wlogger.debug(`SWAGGER_2: parameter_error ${parameter_error}`);
                res.status(500).send('Internal System Error');
                return;
              }
              try {
                await endpoint_function(req, res, next);
              } catch (end_point_error) {
                wlogger.debug(`SWAGGER_2: enpoint_function ${end_point_error}`);
                if (!res.headersSent) {
                  res.status(500).send('Internal System Error');
                }
                return;
              }
            }
          }
        }
      }
    }
  }
}

module.exports = {
  swagger_2_express_initialize,
  swagger_2_express,
};
