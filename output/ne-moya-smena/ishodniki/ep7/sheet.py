import sys
from PIL import Image
f=sys.argv[2:];o=Image.new('RGB',(6*330,587*((len(f)+5)//6)))
for i,n in enumerate(f):
  try:o.paste(Image.open(f'st_{n}.jpg').resize((330,587)),(i%6*330,i//6*587))
  except Exception as e:print(e)
o.save(sys.argv[1])
