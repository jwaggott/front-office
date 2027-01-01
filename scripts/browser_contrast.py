"""Measure computed foreground/background contrast for important UI text."""
import re

def contrast_ratio(locator):
    colors=locator.evaluate('''node=>{const backgrounds=[];for(let el=node;el;el=el.parentElement)backgrounds.push(getComputedStyle(el).backgroundColor);return {foreground:getComputedStyle(node).color,backgrounds};}''')
    def rgba(value):
        parts=[float(v) for v in re.findall(r'[\d.]+',value)]
        return parts if len(parts)==4 else parts+[1]
    def over(front,back):
        return [front[i]*front[3]+back[i]*(1-front[3]) for i in range(3)]
    background=[255,255,255]
    for color in reversed(colors['backgrounds']):background=over(rgba(color),background)
    foreground=over(rgba(colors['foreground']),background)
    def luminance(color):
        channels=[v/255 for v in color]
        linear=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in channels]
        return sum(v*w for v,w in zip(linear,[.2126,.7152,.0722]))
    light,dark=sorted([luminance(foreground),luminance(background)],reverse=True)
    return (light+.05)/(dark+.05)
