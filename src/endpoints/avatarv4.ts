import { z } from 'zod';
import { endpoint } from '..';

const Roblox_Web_Responses_Avatar_ScaleModel = z.object({
  height: z.number(),
  width: z.number(),
  head: z.number(),
  depth: z.number(),
  proportion: z.number(),
  bodyType: z.number(),
});
const Roblox_Api_Avatar_Models_BodyColorsModelV4 = z.object({
  headColor: z.string(),
  torsoColor: z.string(),
  rightArmColor: z.string(),
  leftArmColor: z.string(),
  rightLegColor: z.string(),
  leftLegColor: z.string(),
});
const Roblox_Api_Avatar_Models_AssetTypeModel = z.object({
  id: z.number().int(),
  name: z.string(),
});
const Roblox_Api_Avatar_Models_AssetPosition = z.object({
  X: z.number(),
  Y: z.number(),
  Z: z.number(),
});
const Roblox_Api_Avatar_Models_AssetRotation = z.object({
  X: z.number(),
  Y: z.number(),
  Z: z.number(),
});
const Roblox_Api_Avatar_Models_AssetScale = z.object({
  X: z.number(),
  Y: z.number(),
  Z: z.number(),
});
const Roblox_Api_Avatar_Models_AssetMetaModelV1 = z.object({
  order: z.number().int(),
  puffiness: z.number(),
  position: Roblox_Api_Avatar_Models_AssetPosition,
  rotation: Roblox_Api_Avatar_Models_AssetRotation,
  scale: Roblox_Api_Avatar_Models_AssetScale,
  headShape: z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
    z.literal(10),
    z.literal(11),
    z.literal(12),
    z.literal(13),
    z.literal(14),
    z.literal(15),
    z.literal(16),
    z.literal(17),
    z.literal(18),
    z.literal(19),
    z.literal(20),
    z.literal(21),
    z.literal(22),
    z.literal(23),
    z.literal(24),
    z.literal(25),
    z.literal(26),
    z.literal(27),
    z.literal(28),
    z.literal(29),
  ]),
  staticFacialAnimation: z.boolean(),
  version: z.number().int(),
});
const Roblox_Api_Avatar_Models_AssetModelV2 = z.object({
  id: z.number().int(),
  name: z.string(),
  assetType: Roblox_Api_Avatar_Models_AssetTypeModel,
  currentVersionId: z.number().int(),
  meta: Roblox_Api_Avatar_Models_AssetMetaModelV1,
  availabilityStatus: z.string(),
  expirationTime: z.string().datetime({ offset: true }),
  supportsHeadShapes: z.boolean(),
});
const Roblox_Api_Avatar_Models_V4_AvatarModelV4 = z.object({
  scales: Roblox_Web_Responses_Avatar_ScaleModel,
  playerAvatarType: z.enum(['R6', 'R15']),
  bodyColors: Roblox_Api_Avatar_Models_BodyColorsModelV4,
  assets: z.array(Roblox_Api_Avatar_Models_AssetModelV2),
});
const Roblox_Api_Avatar_Models_EmoteResponseModel = z.object({
  assetId: z.number().int(),
  assetName: z.string(),
  position: z.number().int(),
});
const Roblox_Api_Avatar_Models_V4_AvatarBackgroundModel = z.object({
  backgroundAsset: Roblox_Api_Avatar_Models_AssetModelV2,
});
const Roblox_Api_Avatar_Models_AvatarThumbnailCustomizationCameraModel = z.object({
  fieldOfViewDeg: z.number(),
  yRotDeg: z.number(),
  distanceScale: z.number(),
});
const Roblox_Api_Avatar_Models_AvatarThumbnailCustomizationModel = z.object({
  thumbnailType: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  emoteAssetId: z.number().int(),
  camera: Roblox_Api_Avatar_Models_AvatarThumbnailCustomizationCameraModel,
});
const Roblox_Api_Avatar_Models_V4_AvatarProfileFrameModel = z.object({
  frameAsset: Roblox_Api_Avatar_Models_AssetModelV2,
});
const Roblox_Api_Avatar_Models_V4_AvatarConfigurations = z.object({
  emotes: z.array(Roblox_Api_Avatar_Models_EmoteResponseModel),
  background: Roblox_Api_Avatar_Models_V4_AvatarBackgroundModel,
  thumbnailCustomizations: z.array(Roblox_Api_Avatar_Models_AvatarThumbnailCustomizationModel),
  profileFrame: Roblox_Api_Avatar_Models_V4_AvatarProfileFrameModel,
});
const Roblox_Api_Avatar_Models_V4_AvatarDefinition = z.object({
  avatarModel: Roblox_Api_Avatar_Models_V4_AvatarModelV4,
  avatarConfigurations: Roblox_Api_Avatar_Models_V4_AvatarConfigurations,
});
const Roblox_Api_Avatar_Models_AssetWearModel = z.object({
  id: z.number().int(),
  meta: Roblox_Api_Avatar_Models_AssetMetaModelV1,
});
const Roblox_Api_Avatar_Models_V4_UpdateAvatarModelV4 = z.object({
  scales: Roblox_Web_Responses_Avatar_ScaleModel,
  playerAvatarType: z.union([z.literal(1), z.literal(3)]),
  bodyColors: Roblox_Api_Avatar_Models_BodyColorsModelV4,
  assets: z.array(Roblox_Api_Avatar_Models_AssetWearModel),
});
const Roblox_Api_Avatar_Models_EmoteRequestModel = z.object({
  assetId: z.number().int(),
  position: z.number().int(),
});
const Roblox_Api_Avatar_Models_V4_AvatarBackgroundRequestModel = z.object({
  id: z.number().int(),
});
const Roblox_Api_Avatar_Models_V4_AvatarProfileFrameRequestModel = z.object({
  id: z.number().int(),
});
const Roblox_Api_Avatar_Models_V4_UpdateAvatarConfig = z.object({
  emoteRequestModels: z.array(Roblox_Api_Avatar_Models_EmoteRequestModel),
  thumbnailCustomizationModels: z.array(Roblox_Api_Avatar_Models_AvatarThumbnailCustomizationModel),
  backgroundRequestModel: Roblox_Api_Avatar_Models_V4_AvatarBackgroundRequestModel,
  profileFrameRequestModel: Roblox_Api_Avatar_Models_V4_AvatarProfileFrameRequestModel,
});
const Roblox_Api_Avatar_Models_V4_UpdateAvatarDefinition = z.object({
  updateAvatarModel: Roblox_Api_Avatar_Models_V4_UpdateAvatarModelV4,
  updateAvatarConfig: Roblox_Api_Avatar_Models_V4_UpdateAvatarConfig,
});
const Roblox_Api_Avatar_Models_V4_Request_UpdateAvatarDefinitionRequestV4 = z.object({
  updateTypes: z.array(
    z.union([
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6),
      z.literal(7),
      z.literal(8),
    ]),
  ),
  avatarDefinition: Roblox_Api_Avatar_Models_V4_UpdateAvatarDefinition,
});
const Roblox_Api_Avatar_Models_InvalidBackgroundResponse = z.object({
  BackgroundAssetId: z.number().int(),
  Error: z.string(),
});
const Roblox_Api_Avatar_Models_InvalidProfileFrameResponse = z.object({
  FrameAssetId: z.number().int(),
  Error: z.string(),
});
const Roblox_Api_Avatar_Models_InvalidEmoteResponseModel = z.object({
  assetId: z.number().int(),
  position: z.number().int(),
  error: z.string(),
});
const Roblox_Api_Avatar_Models_V4_Response_InvalidThumbnailCustomizationResponse = z.object({
  ThumbnailCustomizationModel: Roblox_Api_Avatar_Models_AvatarThumbnailCustomizationModel,
  Error: z.string(),
});
const Roblox_Api_Avatar_Models_V4_Response_AvatarValidationResultV4 = z.object({
  invalidAssets: z.array(Roblox_Api_Avatar_Models_AssetModelV2),
  invalidBackground: z.array(Roblox_Api_Avatar_Models_InvalidBackgroundResponse),
  invalidProfileFrame: z.array(Roblox_Api_Avatar_Models_InvalidProfileFrameResponse),
  invalidEmotes: z.array(Roblox_Api_Avatar_Models_InvalidEmoteResponseModel),
  invalidThumbnailCustomizations: z.array(Roblox_Api_Avatar_Models_V4_Response_InvalidThumbnailCustomizationResponse),
});
const Roblox_Api_Avatar_Models_V4_Response_UpdateAvatarDefinitionResponseV4 = z.object({
  success: z.boolean(),
  invalidAssets: z.array(Roblox_Api_Avatar_Models_AssetModelV2),
  validation: Roblox_Api_Avatar_Models_V4_Response_AvatarValidationResultV4,
});
const Roblox_Api_Avatar_Models_V4_OutfitModelV4 = z.object({
  universeId: z.number().int(),
  inventoryType: z.string(),
  id: z.string(),
  name: z.string(),
  isEditable: z.boolean(),
  outfitType: z.string(),
  assets: z.array(Roblox_Api_Avatar_Models_AssetModelV2),
  bodyColors: Roblox_Api_Avatar_Models_BodyColorsModelV4,
  scale: Roblox_Web_Responses_Avatar_ScaleModel,
  playerAvatarType: z.enum(['R6', 'R15']),
});
const Roblox_Api_Avatar_Models_V4_OutfitConfigurations = z.object({
  background: Roblox_Api_Avatar_Models_V4_AvatarBackgroundModel,
});
const Roblox_Api_Avatar_Models_V4_OutfitDefinition = z.object({
  moderationStatus: z.string(),
  bundleId: z.number().int(),
  outfitModel: Roblox_Api_Avatar_Models_V4_OutfitModelV4,
  outfitConfigurations: Roblox_Api_Avatar_Models_V4_OutfitConfigurations,
});
const Roblox_Api_Avatar_Models_V4_UpdateOutfitModelV4 = z.object({
  name: z.string(),
  bodyColors: Roblox_Api_Avatar_Models_BodyColorsModelV4,
  assets: z.array(Roblox_Api_Avatar_Models_AssetWearModel),
  scale: Roblox_Web_Responses_Avatar_ScaleModel,
  playerAvatarType: z.union([z.literal(1), z.literal(3)]),
  outfitType: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(4), z.literal(5), z.literal(6)]),
});
const Roblox_Api_Avatar_Models_V4_UpdateOutfitConfig = z.object({
  backgroundRequestModel: Roblox_Api_Avatar_Models_V4_AvatarBackgroundRequestModel,
});
const Roblox_Api_Avatar_Models_V4_UpdateOutfitDefinition = z.object({
  updateOutfitModel: Roblox_Api_Avatar_Models_V4_UpdateOutfitModelV4,
  updateOutfitConfig: Roblox_Api_Avatar_Models_V4_UpdateOutfitConfig,
});
const Roblox_Api_Avatar_Models_V4_Request_CreateOutfitDefinitionRequestV4 = z.object({
  outfitDefinition: Roblox_Api_Avatar_Models_V4_UpdateOutfitDefinition,
});
const Roblox_Api_Avatar_Models_V4_Response_OutfitValidationResultV4 = z.object({
  unwornAssets: z.array(Roblox_Api_Avatar_Models_AssetModelV2),
  invalidBackground: z.array(Roblox_Api_Avatar_Models_InvalidBackgroundResponse),
});
const Roblox_Api_Avatar_Models_V4_Response_CreateOutfitDefinitionResponseV4 = z.object({
  success: z.boolean(),
  validation: Roblox_Api_Avatar_Models_V4_Response_OutfitValidationResultV4,
});
const Roblox_Api_Avatar_Models_V4_Request_UpdateOutfitDefinitionRequestV4 = z.object({
  updateTypes: z.array(
    z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  ),
  outfitDefinition: Roblox_Api_Avatar_Models_V4_UpdateOutfitDefinition,
});
const Roblox_Api_Avatar_Models_V4_Response_UpdateOutfitDefinitionResponseV4 = z.object({
  success: z.boolean(),
  validation: Roblox_Api_Avatar_Models_V4_Response_OutfitValidationResultV4,
});

/**
 * @api GET https://avatar.roblox.com/v4/avatar
 * @summary Gets the currently wearing avatar definition for the authenticated user.
 * @param selectionTypes Selection types for the avatar data to return.
 * @param Roblox-Place-Id
 * @description Returns an Roblox.Api.Avatar.Models.V4.AvatarDefinition containing an Roblox.Api.Avatar.Models.V4.AvatarModelV4 and Roblox.Api.Avatar.Models.V4.AvatarConfigurations.
 */
export const getAvatar = endpoint({
  method: 'GET',
  path: '/v4/avatar',
  baseUrl: 'https://avatar.roblox.com',
  requestFormat: 'json',
  serializationMethod: {
    selectionTypes: {
      style: 'form',
      explode: true,
    },
    'Roblox-Place-Id': {
      style: 'simple',
    },
  },
  parameters: {
    selectionTypes: z.array(
      z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
    ),
    'Roblox-Place-Id': z.number().int().optional(),
  },
  response: Roblox_Api_Avatar_Models_V4_AvatarDefinition,
  errors: [
    {
      status: 401,
      description: `0: Authorization has been denied for this request.`,
    },
  ],
});
/**
 * @api PATCH https://avatar.roblox.com/v4/avatar
 * @summary Sets the avatar to the incoming avatar using field masks.
 * @param body Model of avatar that we are updating to.
 * @param Roblox-Place-Id 
 * @description Only allows items that you own, are not expired, and are wearable asset types.
Any assets being worn before this method is called are automatically removed.
 */
export const patchAvatar = endpoint({
  method: 'PATCH',
  path: '/v4/avatar',
  baseUrl: 'https://avatar.roblox.com',
  requestFormat: 'json',
  serializationMethod: {
    body: {},
    'Roblox-Place-Id': {
      style: 'simple',
    },
  },
  parameters: {
    'Roblox-Place-Id': z.number().int().optional(),
  },
  body: Roblox_Api_Avatar_Models_V4_Request_UpdateAvatarDefinitionRequestV4,
  response: Roblox_Api_Avatar_Models_V4_Response_UpdateAvatarDefinitionResponseV4,
  errors: [
    {
      status: 400,
      description: `3: Invalid assetId
5: Meta does not apply to specified asset type
7: Required meta is not provided for the specific asset type`,
    },
    {
      status: 401,
      description: `0: Authorization has been denied for this request.`,
    },
    {
      status: 403,
      description: `0: Token Validation Failed`,
    },
    {
      status: 500,
      description: `2: Failed to wear asset.`,
    },
  ],
});
/**
 * @api GET https://avatar.roblox.com/v4/avatar/users/:userId
 * @summary Gets the currently wearing avatar definition for the specified user.
 * @param userId The target user id.
 * @param selectionTypes Selection types for the avatar data to return.
 * @param Roblox-Place-Id 
 * @description Returns an Roblox.Api.Avatar.Models.V4.AvatarDefinition containing an Roblox.Api.Avatar.Models.V4.AvatarModelV4 and Roblox.Api.Avatar.Models.V4.AvatarConfigurations.
Behavior is aligned with the V2 `GET v2/avatar/users/{userId}/avatar` endpoint.
 */
export const getAvatarUsersUserid = endpoint({
  method: 'GET',
  path: '/v4/avatar/users/:userId',
  baseUrl: 'https://avatar.roblox.com',
  requestFormat: 'json',
  serializationMethod: {
    userId: {
      style: 'simple',
    },
    selectionTypes: {
      style: 'form',
      explode: true,
    },
    'Roblox-Place-Id': {
      style: 'simple',
    },
  },
  parameters: {
    userId: z.number().int(),
    selectionTypes: z.array(
      z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
    ),
    'Roblox-Place-Id': z.number().int().optional(),
  },
  response: Roblox_Api_Avatar_Models_V4_AvatarDefinition,
  errors: [
    {
      status: 400,
      description: `1: The specified user does not exist.
2: An account for the given userId does not exist!`,
    },
  ],
});
/**
 * @api PATCH https://avatar.roblox.com/v4/outfits/:outfitId
 * @summary Updates the contents of an outfit.
 * @param body The outfit definition fields to update.
 * @param outfitId The user outfit id.
 * @param Roblox-Place-Id 
 * @description Fails if the user does not own any of the assetIds or if they are not wearable asset types.
Accepts partial updates via update types.
 */
export const patchOutfitsOutfitid = endpoint({
  method: 'PATCH',
  path: '/v4/outfits/:outfitId',
  baseUrl: 'https://avatar.roblox.com',
  requestFormat: 'json',
  serializationMethod: {
    body: {},
    outfitId: {
      style: 'simple',
    },
    'Roblox-Place-Id': {
      style: 'simple',
    },
  },
  parameters: {
    outfitId: z.string(),
    'Roblox-Place-Id': z.number().int().optional(),
  },
  body: Roblox_Api_Avatar_Models_V4_Request_UpdateOutfitDefinitionRequestV4,
  response: Roblox_Api_Avatar_Models_V4_Response_UpdateOutfitDefinitionResponseV4,
  errors: [
    {
      status: 400,
      description: `3: Body colors must be valid BrickColor IDs
4: Invalid outfit name
5: Asset is not wearable by you
8: Invalid Player Avatar Type. Valid types are R6 and R15
11: Meta does not apply to specified asset type
12: Meta is required for this specific asset type
13: Invalid Outfit Type
14: Invalid scale`,
    },
    {
      status: 401,
      description: `0: Authorization has been denied for this request.`,
    },
    {
      status: 403,
      description: `0: Token Validation Failed
2: You don&#x27;t have permission to update this outfit.`,
    },
    {
      status: 404,
      description: `1: The specified userOutfit does not exist!`,
    },
    {
      status: 500,
      description: `6: An error occurred while trying to update the outfit`,
    },
  ],
});
/**
 * @api GET https://avatar.roblox.com/v4/outfits/:outfitId/details
 * @summary Gets the definition for an outfit.
 * @param outfitId The outfit id.
 * @param selectionTypes Selection types for the outfit data to return.
 * @param checkAssetAvailability Whether to return assets with availability status.
 * @param Roblox-Place-Id 
 * @description Returns an Roblox.Api.Avatar.Models.V4.OutfitDefinition containing an Roblox.Api.Avatar.Models.V4.OutfitModelV4 and background Roblox.Api.Avatar.Models.V4.OutfitConfigurations.
Behavior is aligned with the V1/V3 `GET v{1|3}/outfits/{userOutfitId}/details` endpoints (authentication optional).
 */
export const getOutfitsOutfitidDetails = endpoint({
  method: 'GET',
  path: '/v4/outfits/:outfitId/details',
  baseUrl: 'https://avatar.roblox.com',
  requestFormat: 'json',
  serializationMethod: {
    outfitId: {
      style: 'simple',
    },
    selectionTypes: {
      style: 'form',
      explode: true,
    },
    checkAssetAvailability: {
      style: 'form',
      explode: true,
    },
    'Roblox-Place-Id': {
      style: 'simple',
    },
  },
  parameters: {
    outfitId: z.string(),
    selectionTypes: z.array(z.union([z.literal(0), z.literal(1)])).optional(),
    checkAssetAvailability: z.boolean().optional(),
    'Roblox-Place-Id': z.number().int().optional(),
  },
  response: Roblox_Api_Avatar_Models_V4_OutfitDefinition,
  errors: [
    {
      status: 400,
      description: `2: The outfit for the specified userOutfit is invalid.`,
    },
    {
      status: 403,
      description: `3: The requester does not have access to the details for the given user outfit.`,
    },
    {
      status: 404,
      description: `1: The specified userOutfitId is invalid.`,
    },
  ],
});
/**
 * @api POST https://avatar.roblox.com/v4/outfits/create
 * @summary Creates a new outfit.
 * @param body The outfit definition to create.
 * @param Roblox-Place-Id 
 * @description Fails if any of the assetIds are not owned by the user, or not wearable types.
The name property of the request is optional as one will be auto-generated when the request has a null name.
 */
export const postOutfitsCreate = endpoint({
  method: 'POST',
  path: '/v4/outfits/create',
  baseUrl: 'https://avatar.roblox.com',
  requestFormat: 'json',
  serializationMethod: {
    body: {},
    'Roblox-Place-Id': {
      style: 'simple',
    },
  },
  parameters: {
    'Roblox-Place-Id': z.number().int().optional(),
  },
  body: Roblox_Api_Avatar_Models_V4_Request_CreateOutfitDefinitionRequestV4,
  response: Roblox_Api_Avatar_Models_V4_Response_CreateOutfitDefinitionResponseV4,
  errors: [
    {
      status: 400,
      description: `3: Body colors must be valid BrickColor IDs
4: Invalid outfit name
5: Asset is not wearable by you and was not added to the outfit
7: Invalid Player Avatar Type. Valid types are R6 and R15
8: Invalid assetIds
9: Meta does not apply to specified asset type
10: Required meta is not provided for the specific asset type
12: Outfit type invalid or not permitted
13: Invalid Scale`,
    },
    {
      status: 401,
      description: `0: Authorization has been denied for this request.`,
    },
    {
      status: 403,
      description: `0: Token Validation Failed
1: You already have the maximum number of outfits`,
    },
    {
      status: 500,
      description: `6: An error occurred while creating the outfit`,
    },
  ],
});
