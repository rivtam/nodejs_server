// const { resolve_local_refs, property_value_at_absolute_local_path, REF_PROPERTY_NAME, LOCAL_PATH_PREFIX } = require('./swagger_2_express');
// // const swagger_spec = require('./swagger_v2.json');

describe('resolve_local_refs', () => {
  it('Test swagger_2_express', () => {
    debug('Test swagger_2_express');
  });
});

// describe('resolve_local_refs', () => {
//   it('should resolve local references correctly', () => {
//     const spec = {
//       definitions: {
//         Address: {
//           type: 'object',
//           properties: {
//             street: { type: 'string' },
//             city: { type: 'string' },
//           },
//         },
//         User: {
//           type: 'object',
//           properties: {
//             name: { type: 'string' },
//             address: { $ref: '#/definitions/Address' },
//           },
//         },
//       },
//     };

//     resolve_local_refs(spec);

//     expect(spec.definitions.User.properties.address).toEqual({
//       type: 'object',
//       properties: {
//         street: { type: 'string' },
//         city: { type: 'string' },
//       },
//     });
//   });

//   it('should not resolve recursive references', () => {
//     const spec = {
//       definitions: {
//         Node: {
//           type: 'object',
//           properties: {
//             name: { type: 'string' },
//             parent: { $ref: '#/definitions/Node' },
//           },
//         },
//       },
//     };

//     resolve_local_refs(spec);

//     expect(spec.definitions.Node.properties.parent).toEqual({ $ref: '#/definitions/Node' });
//   });

//   it('should not resolve references pointing to other references', () => {
//     const spec = {
//       definitions: {
//         Address: {
//           type: 'object',
//           properties: {
//             street: { type: 'string' },
//             city: { type: 'string' },
//           },
//         },
//         Location: {
//           $ref: '#/definitions/Address',
//         },
//         User: {
//           type: 'object',
//           properties: {
//             name: { type: 'string' },
//             address: { $ref: '#/definitions/Location' },
//           },
//         },
//       },
//     };

//     resolve_local_refs(spec);

//     expect(spec.definitions.User.properties.address).toEqual({ $ref: '#/definitions/Location' });
//   });
// });

// describe('property_value_at_absolute_local_path', () => {
//   it('should return the correct property value at the given path', () => {
//     const spec = {
//       definitions: {
//         Address: {
//           type: 'object',
//           properties: {
//             street: { type: 'string' },
//             city: { type: 'string' },
//           },
//         },
//       },
//     };

//     const path = '#/definitions/Address/properties/street';
//     const value = property_value_at_absolute_local_path(spec, path);

//     expect(value).toEqual({ type: 'string' });
//   });
// });
