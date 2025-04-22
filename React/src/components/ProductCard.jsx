

function ProductCard({product}) {
    
    return (
        <div className="mb-5 pb-5 border-b border-gray-200 last:border-b-0 last:mb-0 last:pb-0">
          <a href={product.url} className="block text-inherit no-underline">
            <img 
              src={product.img} 
              alt={product.name}
              className="w-full h-[180px] object-contain rounded-lg bg-gray-100 p-2.5 transition-transform duration-300 hover:scale-[1.03]"
            />
            <h3 className="flex justify-between items-center text-[0.95rem] leading-relaxed mt-2.5 text-gray-800">
              {product.name}
              <span className="text-orange-500 font-bold whitespace-nowrap ml-2.5">{product.price}€</span>
            </h3>
          </a>
        </div>
      );  
        
      
}
export default ProductCard;