import cloudinary from "./cloudConfig.js"


export const uploadSingleFile = async({Path,dest=""}) =>{
    const {secure_url, public_id }= await cloudinary.uploader.upload(Path,{
            folder: `${process.env.cloudFolder}/${dest}`
        })
        return {secure_url, public_id}
}


export const destroySingleFile = async ({public_id})=>{
    await cloudinary.uploader.destroy(public_id)
}
export const uploadMultiFiles = async({paths =[], dest = ""})=>{
    if (paths.length == 0) {
        throw new Error('no files exits')
    }
    const images = []
    for (const path of paths) {
        const { secure_url, public_id} = await uploadSingelFile({Path:path, dest: `${process.env.cloudFolder}/${dest}`})
        
        images.push({secure_url, public_id}) 
    }
    return images 
}

export const deleteFolder = async ({ folder = ""}) =>{
    console.log(`${process.env.cloudFolder}/${folder}`);
    await cloudinary.api.delete_folder(`${process.env.cloudFolder}/${folder}`)
    
}
export const deletedByPrefix = async({prefix = ""}) =>{
    await cloudinary.api.delete_resources_by_prefix(`${process.env.cloudFolder}/${prefix}`)
}