import { describe, expect, it } from "vitest";
import { compareOpenApiSpecs } from "@/lib/integrations/compare-openapi";
const spec = (op: Record<string, unknown>) => ({openapi:"3.0.3",paths:{"/v1/items":{get:op}}});
const response = (properties: Record<string, unknown>) => ({"200":{description:"OK",content:{"application/json":{schema:{type:"object",properties}}}}});
describe("compareOpenApiSpecs",()=>{
 it("detects removed endpoint and operation",()=>{
  const old={openapi:"3.0.3",paths:{"/gone":{get:{responses:response({id:{type:"string"}})}},"/items":{get:{responses:response({id:{type:"string"}})}}}};
  const next={openapi:"3.0.3",paths:{"/items":{post:{responses:response({id:{type:"string"}})}}}};
  expect(compareOpenApiSpecs(old,next).map(x=>x.kind)).toEqual(expect.arrayContaining(["endpoint_removed","operation_removed"]));
 });
 it("detects removed request and response fields",()=>{
  const old=spec({requestBody:{content:{"application/json":{schema:{type:"object",properties:{name:{type:"string"},note:{type:"string"}}}}}},responses:response({id:{type:"string"},state:{type:"string"}})});
  const next=spec({requestBody:{content:{"application/json":{schema:{type:"object",properties:{name:{type:"string"}}}}}},responses:response({id:{type:"string"}})});
  expect(compareOpenApiSpecs(old,next).map(x=>x.kind)).toEqual(expect.arrayContaining(["request_field_removed","response_field_removed"]));
 });
 it("marks deprecation as non-breaking",()=>{
  expect(compareOpenApiSpecs(spec({responses:response({})}),spec({deprecated:true,responses:response({})}))).toMatchObject([{kind:"operation_deprecated",breaking:false}]);
 });
 it("detects removed parameters",()=>{
  const old=spec({parameters:[{name:"limit",in:"query"}],responses:response({})});
  const next=spec({parameters:[],responses:response({})});
  expect(compareOpenApiSpecs(old,next)[0].kind).toBe("parameter_removed");
 });
 it("rejects invalid and empty specs",()=>{
  expect(()=>compareOpenApiSpecs("{","{}")).toThrow(/valid JSON/);
  expect(()=>compareOpenApiSpecs({paths:{}},{paths:{}})).toThrow(/non-empty paths/);
 });
});
